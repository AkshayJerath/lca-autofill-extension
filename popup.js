/**
 * LCA AutoFill — Popup Script
 *
 * Handles:
 *  - JSON file loading and validation
 *  - Communication with background.js → content.js
 *  - UI state management (loading, results, logs)
 */

// ─── State ───────────────────────────────────────────────────────────────────

let answers = null;       // Parsed JSON answers
let activeTabId = null;   // ID of the FLAG tab
let isOnFlag = false;     // Whether current tab is the FLAG portal

// ─── DOM refs ────────────────────────────────────────────────────────────────

const uploadZone     = document.getElementById("upload-zone");
const jsonFileInput  = document.getElementById("json-file");
const fileNameEl     = document.getElementById("file-name");
const sectionSelect  = document.getElementById("section-select");
const detectedBadge  = document.getElementById("detected-badge");
const btnSection     = document.getElementById("btn-section");
const btnAll         = document.getElementById("btn-all");
const statusDot      = document.getElementById("status-dot");
const statusText     = document.getElementById("status-text");
const summaryEl      = document.getElementById("summary");
const logToggle      = document.getElementById("log-toggle");
const logPanel       = document.getElementById("log-panel");
const notOnFlag      = document.getElementById("not-on-flag");

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  // Load saved answers from storage
  const stored = await chrome.storage.local.get(["answers", "fileName"]);
  if (stored.answers) {
    answers = stored.answers;
    fileNameEl.textContent = stored.fileName || "answers.json (saved)";
    uploadZone.classList.add("has-file");
    setStatus("idle", "Saved JSON loaded. Ready to fill.");
    enableButtons();
  }

  // Check current tab
  const tabInfo = await getActiveTab();
  if (tabInfo) {
    activeTabId = tabInfo.id;
    isOnFlag = tabInfo.url && (
      tabInfo.url.includes("flag.dol.gov") ||
      tabInfo.url.includes("icert.dol.gov")
    );

    if (!isOnFlag) {
      notOnFlag.style.display = "block";
      disableButtons();
    } else {
      notOnFlag.style.display = "none";
      // Try to detect the current section
      await detectSection();
    }
  }
}

// ─── Tab helpers ─────────────────────────────────────────────────────────────

function getActiveTab() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "GET_ACTIVE_TAB" }, (res) => {
      resolve(res ? res.tab : null);
    });
  });
}

async function detectSection() {
  if (!activeTabId || !isOnFlag) return;

  try {
    const response = await sendToContent({ type: "DETECT_SECTION" });
    if (response && response.section) {
      const sec = response.section;
      sectionSelect.value = sec;
      detectedBadge.style.display = "inline-flex";
      detectedBadge.textContent = `🔍 Detected: ${sec}`;
    }
  } catch (e) {
    // Content script might not be injected yet on first load — that's fine
  }
}

// ─── File Upload ─────────────────────────────────────────────────────────────

jsonFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  readJsonFile(file);
});

// Drag and drop
uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadZone.style.borderColor = "#2563a8";
});
uploadZone.addEventListener("dragleave", () => {
  uploadZone.style.borderColor = "";
});
uploadZone.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadZone.style.borderColor = "";
  const file = e.dataTransfer.files[0];
  if (file) readJsonFile(file);
});

function readJsonFile(file) {
  if (!file.name.endsWith(".json") && file.type !== "application/json") {
    setStatus("error", "Please upload a .json file.");
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      answers = parsed;

      // Persist to storage so it survives popup close
      chrome.storage.local.set({ answers: parsed, fileName: file.name });

      uploadZone.classList.add("has-file");
      fileNameEl.textContent = file.name;
      setStatus("idle", `Loaded ${Object.keys(parsed).length} answers. Ready.`);
      enableButtons();
    } catch (err) {
      setStatus("error", "Invalid JSON file: " + err.message);
    }
  };
  reader.readAsText(file);
}

// ─── Fill Handlers ────────────────────────────────────────────────────────────

btnSection.addEventListener("click", async () => {
  if (!answers || !activeTabId) return;
  const section = sectionSelect.value;
  await runFill("FILL_SECTION", section);
});

btnAll.addEventListener("click", async () => {
  if (!answers || !activeTabId) return;
  const confirmed = confirm(
    "This will attempt to fill ALL sections (A–K) on the current page.\n\n" +
    "Make sure you are on the FLAG portal LCA form.\n\n" +
    "The form will NOT be submitted automatically — you must review and submit manually.\n\n" +
    "Continue?"
  );
  if (!confirmed) return;
  await runFill("FILL_ALL", null);
});

async function runFill(fillType, section) {
  setStatus("running", fillType === "FILL_ALL"
    ? "Filling all sections…"
    : `Filling section ${section}…`
  );
  disableButtons();
  clearLog();
  summaryEl.style.display = "none";

  try {
    // Inject registry + trigger fill via background script
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: "INJECT_AND_FILL",
          tabId: activeTabId,
          answers,
          fillType,
          section,
        },
        (res) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(res);
          }
        }
      );
    });

    if (!response || !response.success) {
      setStatus("error", "Fill failed: " + (response ? response.error : "no response"));
      enableButtons();
      return;
    }

    const { results } = response;
    renderResults(results, section || "ALL");

  } catch (err) {
    setStatus("error", "Error: " + err.message);
    logLine("fail", "Error: " + err.message);
    logToggle.style.display = "block";
    enableButtons();
  }
}

// ─── Results rendering ────────────────────────────────────────────────────────

function renderResults(results, section) {
  const { filled, skipped, failed, notFound } = results;
  const total = filled.length + skipped.length + failed.length + notFound.length;

  const filledCount   = filled.length;
  const skippedCount  = skipped.length;
  const missedCount   = notFound.length;
  const failedCount   = failed.length;

  // Status
  if (failedCount === 0 && missedCount === 0) {
    setStatus("ok", `Section ${section}: ${filledCount} fields filled successfully.`);
  } else if (filledCount > 0) {
    setStatus("ok",
      `Done. ${filledCount} filled · ${missedCount} not found · ${failedCount} failed`
    );
  } else {
    setStatus("error", "No fields were filled. Check the log.");
  }

  // Summary pills
  summaryEl.innerHTML = "";
  if (filledCount > 0)  summaryEl.innerHTML += pill("green",  `✓ ${filledCount} filled`);
  if (skippedCount > 0) summaryEl.innerHTML += pill("gray",   `– ${skippedCount} skipped`);
  if (missedCount > 0)  summaryEl.innerHTML += pill("orange", `? ${missedCount} not found`);
  if (failedCount > 0)  summaryEl.innerHTML += pill("red",    `✗ ${failedCount} failed`);
  summaryEl.style.display = "flex";

  // Log
  for (const f of filled) {
    logLine("ok", `✓ ${f.key}: "${String(f.value).substring(0, 40)}"`);
  }
  for (const s of skipped) {
    logLine("skip", `– ${s.key}: ${s.reason}`);
  }
  for (const n of notFound) {
    logLine("miss", `? ${n.key}: element not found — ${n.description}`);
  }
  for (const f of failed) {
    logLine("fail", `✗ ${f.key}: ${f.error || "fill failed"}`);
  }

  if (total > 0) {
    logToggle.style.display = "block";
  }

  enableButtons();
}

function pill(color, text) {
  return `<span class="pill pill-${color}">${text}</span>`;
}

// ─── Log helpers ──────────────────────────────────────────────────────────────

logToggle.addEventListener("click", () => {
  const visible = logPanel.classList.toggle("visible");
  logToggle.textContent = visible ? "Hide log ▴" : "Show log ▾";
});

function logLine(cls, text) {
  const div = document.createElement("div");
  div.className = `log-line log-${cls}`;
  div.textContent = text;
  logPanel.appendChild(div);
  logPanel.scrollTop = logPanel.scrollHeight;
}

function clearLog() {
  logPanel.innerHTML = "";
  logPanel.classList.remove("visible");
  logToggle.style.display = "none";
  logToggle.textContent = "Show log ▾";
}

// ─── Status helpers ───────────────────────────────────────────────────────────

function setStatus(state, text) {
  statusDot.className = `status-dot ${state}`;
  statusText.textContent = text;
}

function enableButtons() {
  const canFill = !!answers && isOnFlag;
  btnSection.disabled = !canFill;
  btnAll.disabled = !canFill;
}

function disableButtons() {
  btnSection.disabled = true;
  btnAll.disabled = true;
}

// ─── Send to content script directly ─────────────────────────────────────────

function sendToContent(message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(activeTabId, message, (res) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(res);
      }
    });
  });
}

// ─── Boot ────────────────────────────────────────────────────────────────────

init();
