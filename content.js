/**
 * LCA AutoFill — Content Script
 * Injected into flag.dol.gov pages.
 *
 * Responsibilities:
 *  1. Listen for messages from the popup (FILL_SECTION, FILL_ALL, PING)
 *  2. Find DOM elements using the registry's selector strategies
 *  3. Fill each field using the correct interaction method
 *  4. Report results back to the popup
 */

// ─── Idempotency guard ───────────────────────────────────────────────────────
// background.js re-injects this script on every fill click to ensure the
// listener is present. This guard prevents duplicate listener registration.
if (window.__lcaAutofillLoaded) {
  // Already loaded — skip re-execution entirely
  // (the existing listener will handle messages)
} else {
  window.__lcaAutofillLoaded = true;

// ─── Utilities ──────────────────────────────────────────────────────────────

/**
 * Wait for a selector to appear in the DOM (up to maxMs milliseconds).
 * Returns the element or null on timeout.
 */
function waitForElement(selector, maxMs = 5000) {
  return new Promise((resolve) => {
    const el = document.querySelector(selector);
    if (el) return resolve(el);

    const observer = new MutationObserver(() => {
      const found = document.querySelector(selector);
      if (found) {
        observer.disconnect();
        resolve(found);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, maxMs);
  });
}

/** Sleep helper */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Dispatch native React/Angular-compatible input + change events.
 * Simply setting .value does nothing in React — we must trigger the
 * native setter so the framework's synthetic event system picks it up.
 */
function setNativeValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const nativeSetter =
    Object.getOwnPropertyDescriptor(proto, "value") ||
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");

  if (nativeSetter && nativeSetter.set) {
    nativeSetter.set.call(el, value);
  } else {
    el.value = value;
  }

  el.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
}

/**
 * Try each strategy in order; return the first matching element (or null).
 *
 * For radio/checkbox fields, returns an ARRAY of all option elements so the
 * caller can pick the right option.  Elements can be native <input type="radio">
 * OR elements with [role="radio"] (React custom components).
 */
function findElement(strategies, fieldType) {
  if (!strategies || strategies.length === 0) return null;
  const isChoice = fieldType === "radio" || fieldType === "checkbox";

  for (const strategy of strategies) {
    let el = null;

    try {
      switch (strategy.by) {

        case "id":
          el = document.getElementById(strategy.value);
          if (el && isChoice) {
            // Return the whole same-name group
            const grp = el.name
              ? Array.from(document.querySelectorAll(`input[name="${el.name}"]`))
              : [el];
            if (grp.length > 0) return grp;
          }
          break;

        case "name":
          if (isChoice) {
            // Native inputs
            const native = document.querySelectorAll(`input[name="${strategy.value}"]`);
            if (native.length > 0) return Array.from(native);
            // ARIA role group
            const aria = findAriaRadioGroup(strategy.value);
            if (aria) return aria;
          } else {
            el = document.querySelector(`[name="${strategy.value}"]`);
          }
          break;

        case "css":
          if (isChoice) {
            const els = document.querySelectorAll(strategy.value);
            if (els.length > 0) return Array.from(els);
          } else {
            el = document.querySelector(strategy.value);
          }
          break;

        case "aria":
          el = document.querySelector(`[aria-label*="${strategy.value}" i]`);
          if (!el) el = document.querySelector(`[title*="${strategy.value}" i]`);
          if (el && isChoice) {
            // Walk up to find a radiogroup
            const rg = el.closest("[role='radiogroup']");
            if (rg) {
              const opts = Array.from(rg.querySelectorAll("[role='radio'], input[type='radio']"));
              if (opts.length > 0) return opts;
            }
            return [el];
          }
          break;

        case "placeholder":
          el = document.querySelector(
            `input[placeholder*="${strategy.value}" i], textarea[placeholder*="${strategy.value}" i]`
          );
          break;

        case "label": {
          // Find all <label> elements whose text contains the strategy value
          const labels = Array.from(document.querySelectorAll("label")).filter(
            (lbl) => lbl.textContent.trim().toLowerCase().includes(strategy.value.toLowerCase())
          );

          for (const lbl of labels) {
            // ── 1. label[for] ─────────────────────────────────────────────────
            if (lbl.htmlFor) {
              const target = document.getElementById(lbl.htmlFor);
              if (target) {
                if (isChoice) {
                  if (target.name) {
                    const grp = Array.from(document.querySelectorAll(`input[name="${target.name}"]`));
                    if (grp.length > 0) return grp;
                  }
                  return [target];
                }
                el = target;
                break;
              }
            }

            // ── 2. label wraps the input / role=radio ─────────────────────────
            const wrappedInput = lbl.querySelector("input, select, textarea");
            if (wrappedInput) {
              if (isChoice) {
                if (wrappedInput.name) {
                  const grp = Array.from(document.querySelectorAll(`input[name="${wrappedInput.name}"]`));
                  if (grp.length > 0) return grp;
                }
                return [wrappedInput];
              }
              el = wrappedInput;
              break;
            }

            // ── 3. Look for a [role=radiogroup] near or around this label ─────
            if (isChoice) {
              // Parent container might be a radiogroup
              const container = lbl.closest("[role='radiogroup']") ||
                                lbl.nextElementSibling?.closest?.("[role='radiogroup']") ||
                                lbl.parentElement?.querySelector("[role='radiogroup']");
              if (container) {
                const opts = Array.from(container.querySelectorAll("[role='radio'], input[type='radio']"));
                if (opts.length > 0) return opts;
              }
              // Also look at next siblings for a group container
              let sib = lbl.nextElementSibling;
              while (sib) {
                const radios = sib.querySelectorAll("[role='radio'], input[type='radio']");
                if (radios.length > 0) return Array.from(radios);
                if (sib.matches("input, select, textarea")) break;
                sib = sib.nextElementSibling;
              }
            }

            // ── 4. Next sibling input (text/select) ───────────────────────────
            let sibling = lbl.nextElementSibling;
            while (sibling) {
              if (
                sibling.matches("input, select, textarea") ||
                sibling.querySelector("input, select, textarea")
              ) {
                const found = sibling.matches("input, select, textarea")
                  ? sibling
                  : sibling.querySelector("input, select, textarea");
                if (found) { el = found; break; }
              }
              sibling = sibling.nextElementSibling;
            }
            if (el) break;
          }

          // ── 5. Fallback: scan for a [role=radiogroup] whose accessible name
          //      or aria-labelledby text contains the strategy value ────────────
          if (!el && isChoice) {
            const rgs = document.querySelectorAll("[role='radiogroup']");
            for (const rg of rgs) {
              const labelledBy = rg.getAttribute("aria-labelledby");
              const labelEl = labelledBy ? document.getElementById(labelledBy) : null;
              const rgLabel = (
                (labelEl ? labelEl.textContent : "") ||
                rg.getAttribute("aria-label") ||
                ""
              ).toLowerCase();
              if (rgLabel.includes(strategy.value.toLowerCase())) {
                const opts = Array.from(rg.querySelectorAll("[role='radio'], input[type='radio']"));
                if (opts.length > 0) return opts;
              }
            }
          }

          break;
        }
      }
    } catch (err) {
      console.warn("[LCA AutoFill] Strategy error:", strategy, err);
    }

    if (el) return el;
  }

  return null;
}

/**
 * Find a group of [role=radio] elements whose radiogroup has an
 * accessible name containing `groupName`.
 * This covers React/Angular custom radio widgets.
 */
function findAriaRadioGroup(groupName) {
  const needle = groupName.toLowerCase();
  const groups = document.querySelectorAll("[role='radiogroup']");
  for (const rg of groups) {
    const labelId  = rg.getAttribute("aria-labelledby");
    const labelEl  = labelId ? document.getElementById(labelId) : null;
    const text = (
      (labelEl ? labelEl.textContent : "") ||
      rg.getAttribute("aria-label")        ||
      rg.getAttribute("name")              ||
      ""
    ).toLowerCase();
    if (text.includes(needle)) {
      const opts = Array.from(rg.querySelectorAll("[role='radio'], input[type='radio']"));
      if (opts.length > 0) return opts;
    }
  }
  return null;
}


// ─── Field Fillers ──────────────────────────────────────────────────────────

/**
 * Fill a text or date input.
 */
async function fillText(el, value) {
  if (!el || value === null || value === undefined) return false;
  const v = String(value);
  el.focus();
  setNativeValue(el, v);
  el.blur();
  return true;
}

/**
 * Fill a <select> dropdown OR a custom React/Angular dropdown widget.
 * For native selects: tries exact/partial match by value and text.
 * For custom dropdowns: clicks the trigger, waits for option list, clicks best match.
 */
async function fillSelect(el, value) {
  if (!el || value === null || value === undefined) return false;
  const v = String(value).trim();
  const vLow = v.toLowerCase();

  // ── Native <select> ────────────────────────────────────────────────────────
  if (el.tagName === "SELECT") {
    const options = Array.from(el.options);
    let opt = options.find((o) => o.value.toLowerCase() === vLow);           // exact value
    if (!opt) opt = options.find((o) => o.text.trim().toLowerCase() === vLow); // exact text
    if (!opt) opt = options.find((o) => o.text.trim().toLowerCase().includes(vLow)); // partial text
    if (!opt) opt = options.find((o) => o.value.toLowerCase().includes(vLow)); // partial value
    if (!opt) {
      console.warn(`[LCA AutoFill] No option found for "${value}" in <select>`);
      return false;
    }
    el.focus();
    setNativeValue(el, opt.value);
    el.blur();
    return true;
  }

  // ── Custom dropdown widget (React Select, ng-select, MUI, etc.) ────────────
  return await fillCustomDropdown(el, v);
}

/**
 * Handle React/Angular custom dropdown components.
 * Clicks the trigger element to open the dropdown, waits for option list,
 * then clicks the best matching option.
 */
async function fillCustomDropdown(trigger, value) {
  const vLow = String(value).trim().toLowerCase();

  // Click to open
  trigger.click();
  trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  await sleep(400);

  // Try to find option items in common dropdown frameworks
  const optionSelectors = [
    "[role='option']",
    "[role='listbox'] [role='option']",
    "[role='listbox'] li",
    ".select__option",            // React Select
    ".ng-option",                  // ng-select
    ".mat-option",                 // Angular Material
    ".dropdown-item",
    ".Select-option",
    ".ant-select-item-option",     // Ant Design
    "ul.dropdown-menu li",
    ".p-dropdown-item",            // PrimeNG
  ];

  let bestOption = null;
  for (let attempt = 0; attempt < 15; attempt++) {
    for (const sel of optionSelectors) {
      const items = Array.from(document.querySelectorAll(sel)).filter(
        (el) => el.offsetParent !== null  // visible only
      );
      if (items.length === 0) continue;

      // Exact match first
      let match = items.find((i) => i.textContent.trim().toLowerCase() === vLow);
      // Partial match
      if (!match) match = items.find((i) => i.textContent.trim().toLowerCase().includes(vLow));
      // Reverse partial (value contains option text)
      if (!match) match = items.find((i) => {
        const t = i.textContent.trim().toLowerCase();
        return t.length >= 2 && vLow.includes(t);
      });

      if (match) { bestOption = match; break; }
    }
    if (bestOption) break;
    await sleep(150);
  }

  if (!bestOption) {
    // Close the dropdown and give up
    document.body.click();
    console.warn(`[LCA AutoFill] Custom dropdown: no option matched "${value}"`);
    return false;
  }

  bestOption.click();
  bestOption.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  await sleep(200);
  return true;
}


/**
 * Fill a radio button group.
 * elements = array of <input type="radio"> OR [role="radio"] elements.
 * value = the text to match (e.g. "Yes", "No", "H-1B").
 *
 * Fires a full React-compatible event sequence:
 *   pointerdown → mousedown → pointerup → mouseup → click → change
 */
async function fillRadio(elements, value) {
  if (!elements || elements.length === 0 || !value) return false;
  const v = String(value).trim().toLowerCase();

  let target = null;

  // ── Pass 1: try label, value, id matching ──────────────────────────────────
  for (const el of elements) {
    const labelText = getLabelText(el).toLowerCase();
    const elValue   = (el.value   || "").toLowerCase();
    const elId      = (el.id      || "").toLowerCase();
    const ariaLabel = (el.getAttribute("aria-label") || "").toLowerCase();
    const textContent = (el.textContent || "").trim().toLowerCase();

    if (
      labelText   === v || labelText.includes(v)   ||
      elValue     === v || elValue.includes(v)      ||
      elId.includes(v)                              ||
      ariaLabel   === v || ariaLabel.includes(v)    ||
      textContent === v || textContent.includes(v)
    ) {
      target = el;
      break;
    }
  }

  // ── Pass 2: position-based last resort ────────────────────────────────────
  if (!target) {
    if (v === "yes" && elements.length >= 1) target = elements[0];
    else if (v === "no" && elements.length >= 2) target = elements[1];
    else if (v === "true" && elements.length >= 1) target = elements[0];
    else if (v === "false" && elements.length >= 2) target = elements[1];
  }

  if (!target) {
    console.warn(`[LCA AutoFill] No radio option matched "${value}" — elements:`, elements.map(e => ({ id: e.id, value: e.value, label: getLabelText(e) })));
    return false;
  }

  // ── React-compatible click sequence ───────────────────────────────────────
  reactClick(target);
  return true;
}

/**
 * Dispatch a full pointer+mouse+click event sequence that React's synthetic
 * event system will recognise. A plain el.click() is often swallowed.
 */
function reactClick(el) {
  const opts = { bubbles: true, cancelable: true };
  el.dispatchEvent(new PointerEvent("pointerover",  opts));
  el.dispatchEvent(new PointerEvent("pointerenter", opts));
  el.dispatchEvent(new MouseEvent(  "mouseover",    opts));
  el.dispatchEvent(new MouseEvent(  "mouseenter",   opts));
  el.dispatchEvent(new PointerEvent("pointerdown",  opts));
  el.dispatchEvent(new MouseEvent(  "mousedown",    opts));
  el.dispatchEvent(new PointerEvent("pointerup",    opts));
  el.dispatchEvent(new MouseEvent(  "mouseup",      opts));
  el.click();
  el.dispatchEvent(new Event(       "change",       { bubbles: true }));
  el.dispatchEvent(new Event(       "input",        { bubbles: true }));
  el.focus();
}

/**
 * Fill a checkbox.
 * value "/On", "true", "yes", "1", "on" = check; otherwise = uncheck.
 * Also handles React-rendered checkboxes via reactClick.
 */
async function fillCheckbox(el, value) {
  if (!el) return false;
  const v = String(value).trim().toLowerCase();
  const shouldCheck = (
    value === "/On" ||
    v === "true"   ||
    v === "yes"    ||
    v === "1"      ||
    v === "on"     ||
    v === "checked"
  );

  if (el.checked !== shouldCheck) {
    reactClick(el);
  }
  return true;
}

/**
 * Fill a typeahead / autocomplete input.
 * Types slowly, waits for the dropdown, then clicks the best matching option.
 */
async function fillTypeahead(el, value) {
  if (!el || !value) return false;

  el.focus();
  setNativeValue(el, "");
  await sleep(100);

  // Type character by character to trigger suggestions
  const chars = String(value).split("");
  for (const ch of chars) {
    setNativeValue(el, el.value + ch);
    await sleep(40);
  }

  // Wait up to 3 seconds for a dropdown to appear
  await sleep(300);
  const dropdown = await waitForDropdown(value, 3000);

  if (dropdown) {
    dropdown.click();
    await sleep(200);
    return true;
  }

  // Fallback: just leave the typed value if no dropdown appeared
  console.warn(`[LCA AutoFill] Typeahead dropdown not found for "${value}", leaving typed value`);
  el.blur();
  return true;
}

/**
 * Wait for a visible suggestion list item matching the value to appear.
 */
async function waitForDropdown(value, maxMs) {
  const v = String(value).trim().toLowerCase();
  const start = Date.now();

  while (Date.now() - start < maxMs) {
    // Common selectors for suggestion lists
    const candidates = document.querySelectorAll(
      [
        "[role='option']",
        "[role='listbox'] li",
        ".suggestion-item",
        ".autocomplete-option",
        ".dropdown-item",
        "ul.autocomplete li",
        ".mat-option",
        ".ng-option",
        ".select2-results__option",
      ].join(", ")
    );

    for (const c of candidates) {
      const text = c.textContent.trim().toLowerCase();
      if (text.includes(v) || v.includes(text.substring(0, Math.min(text.length, 8)))) {
        return c;
      }
    }

    await sleep(100);
  }
  return null;
}

/**
 * Get the label text for an input element.
 */
function getLabelText(el) {
  // label[for]
  if (el.id) {
    const lbl = document.querySelector(`label[for="${el.id}"]`);
    if (lbl) return lbl.textContent.trim();
  }
  // Wrapping label
  const parent = el.closest("label");
  if (parent) return parent.textContent.trim();
  // aria-label
  if (el.getAttribute("aria-label")) return el.getAttribute("aria-label");
  // Preceding sibling text
  return el.name || el.value || "";
}

// ─── Main Filler ────────────────────────────────────────────────────────────

/**
 * Fill all fields in the given section (or all sections if section === "ALL").
 * Returns a results object: { filled: [], skipped: [], failed: [], notFound: [] }
 */
async function fillFields(answers, targetSection) {
  const results = { filled: [], skipped: [], failed: [], notFound: [] };

  const keysToFill = Object.keys(FIELD_REGISTRY).filter((key) => {
    const reg = FIELD_REGISTRY[key];
    return targetSection === "ALL" || reg.section === targetSection;
  });

  for (const key of keysToFill) {
    const value = answers[key];
    const reg = FIELD_REGISTRY[key];

    // Skip empty values (don't wipe existing data)
    if (value === "" || value === null || value === undefined) {
      results.skipped.push({ key, reason: "empty value in JSON" });
      continue;
    }

    // Skip fields marked as skip type
    if (reg.type === "skip") {
      results.skipped.push({ key, reason: "signature/manual field" });
      continue;
    }

    try {
      let success = false;

      if (reg.type === "radio") {
        const elements = findElement(reg.strategies, "radio");
        if (!elements || (Array.isArray(elements) && elements.length === 0)) {
          results.notFound.push({ key, description: reg.description });
          continue;
        }
        const arr = Array.isArray(elements) ? elements : [elements];
        success = await fillRadio(arr, value);

      } else if (reg.type === "checkbox") {
        const el = findElement(reg.strategies, "checkbox");
        if (!el || (Array.isArray(el) && el.length === 0)) {
          results.notFound.push({ key, description: reg.description });
          continue;
        }
        const checkbox = Array.isArray(el) ? el[0] : el;
        success = await fillCheckbox(checkbox, value);

      } else if (reg.type === "select") {
        const el = findElement(reg.strategies, "select");
        if (!el) {
          results.notFound.push({ key, description: reg.description });
          continue;
        }
        success = await fillSelect(el, value);

      } else if (reg.type === "typeahead") {
        const el = findElement(reg.strategies, "text");
        if (!el) {
          results.notFound.push({ key, description: reg.description });
          continue;
        }
        success = await fillTypeahead(el, value);

      } else {
        // text or date
        const el = findElement(reg.strategies, reg.type);
        if (!el) {
          results.notFound.push({ key, description: reg.description });
          continue;
        }
        success = await fillText(el, value);
      }

      if (success) {
        results.filled.push({ key, value });
      } else {
        results.failed.push({ key, description: reg.description, value });
      }

      // Small pause between fields to avoid triggering rate limits or race conditions
      await sleep(80);

    } catch (err) {
      console.error(`[LCA AutoFill] Error filling key ${key}:`, err);
      results.failed.push({ key, description: reg.description, error: err.message });
    }
  }

  return results;
}

// ─── Detect Current Section ──────────────────────────────────────────────────

/**
 * Try to detect which form section is currently active by inspecting:
 * - The URL path
 * - Active sidebar step
 * - Page heading text
 */
function detectCurrentSection() {
  const url = window.location.href.toLowerCase();

  // URL-based detection
  const sectionMap = {
    "/section-a": "A",
    "/section-b": "B",
    "/section-c": "C",
    "/section-d": "D",
    "/section-e": "E",
    "/section-f": "F",
    "/section-g": "G",
    "/section-h": "H",
    "/section-i": "I",
    "/section-j": "J",
    "/section-k": "K",
  };
  for (const [path, section] of Object.entries(sectionMap)) {
    if (url.includes(path)) return section;
  }

  // Sidebar active step detection
  const activeSidebarItem = document.querySelector(
    ".active-step, [aria-current='step'], .selected-step, .current-step"
  );
  if (activeSidebarItem) {
    const text = activeSidebarItem.textContent.trim();
    const match = text.match(/^([A-K])\./);
    if (match) return match[1];
  }

  // Page heading detection
  const heading = document.querySelector("h1, h2, .section-title");
  if (heading) {
    const text = heading.textContent.trim();
    const match = text.match(/Section\s+([A-K])/i);
    if (match) return match[1].toUpperCase();
  }

  return null;
}

// ─── Message Listener ────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "PING") {
    sendResponse({ alive: true, section: detectCurrentSection() });
    return true;
  }

  if (message.type === "FILL_SECTION" || message.type === "FILL_ALL") {
    const { answers, section } = message;
    const targetSection = message.type === "FILL_ALL" ? "ALL" : section;

    fillFields(answers, targetSection)
      .then((results) => sendResponse({ success: true, results }))
      .catch((err) =>
        sendResponse({ success: false, error: err.message })
      );

    return true; // async response
  }

  if (message.type === "DETECT_SECTION") {
    sendResponse({ section: detectCurrentSection() });
    return true;
  }
});

// Announce content script is ready
console.log("[LCA AutoFill] Content script loaded on", window.location.href);

} // end idempotency guard
