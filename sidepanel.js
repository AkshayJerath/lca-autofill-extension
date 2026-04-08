/**
 * LCA AutoFill — Side Panel Script
 *
 * Persists across navigations (unlike the popup).
 * Uploads JSON once, lets user pick section A–K, fills,
 * and shows the full log in-panel — no more losing results.
 */

// ─── State ───────────────────────────────────────────────────────────────────

let answers     = null;    // Parsed JSON answers
let activeTabId = null;    // ID of the FLAG tab
let isOnFlag    = false;   // Whether current tab is the FLAG portal
let selectedSec = "A";     // Currently selected section pill
let logEntries  = [];      // Persisted log lines [{cls, text}]

// ─── DOM refs ────────────────────────────────────────────────────────────────

const uploadZone     = document.getElementById("upload-zone");
const jsonFileInput  = document.getElementById("json-file");
const uploadIcon     = document.getElementById("upload-icon");
const uploadHint     = document.getElementById("upload-hint");
const fileBadgeWrap  = document.getElementById("file-badge-wrap");
const fileNameEl     = document.getElementById("file-name");
const fileClear      = document.getElementById("file-clear");
const sectionGrid    = document.getElementById("section-grid");
const detectedHint   = document.getElementById("detected-hint");
const btnFill        = document.getElementById("btn-fill");
const btnAll         = document.getElementById("btn-all");
const statusBar      = document.getElementById("status-bar");
const statusDot      = document.getElementById("status-dot");
const statusText     = document.getElementById("status-text");
const summaryEl      = document.getElementById("summary");
const logPanel       = document.getElementById("log-panel");
const logClear       = document.getElementById("log-clear");
const notOnFlag      = document.getElementById("not-on-flag");

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  // 1. Restore saved answers from storage
  const stored = await chrome.storage.local.get(["answers", "fileName", "logEntries"]);
  if (stored.answers) {
    answers = stored.answers;
    showFileBadge(stored.fileName || "answers.json");
    setStatus("idle", `Saved file loaded — ${Object.keys(answers).length} answers ready.`);
  }

  // Restore log
  if (stored.logEntries && stored.logEntries.length > 0) {
    logEntries = stored.logEntries;
    renderLog();
  }

  // 2. Get active tab info
  await refreshTab();

  // 3. Listen for tab changes so we stay accurate
  chrome.tabs.onActivated.addListener(async () => {
    await refreshTab();
  });
  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status === "complete" && tabId === activeTabId) {
      await refreshTab();
    }
  });
}

async function refreshTab() {
  const tab = await getActiveTab();
  if (!tab) return;

  activeTabId = tab.id;
  isOnFlag = tab.url && (
    tab.url.includes("flag.dol.gov") ||
    tab.url.includes("icert.dol.gov")
  );

  if (!isOnFlag) {
    notOnFlag.classList.remove("hidden");
    disableButtons();
  } else {
    notOnFlag.classList.add("hidden");
    if (answers) enableButtons();
    await detectSection();
  }
}

// ─── Tab helpers ─────────────────────────────────────────────────────────────

function getActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs && tabs.length > 0 ? tabs[0] : null);
    });
  });
}

async function detectSection() {
  if (!activeTabId || !isOnFlag) return;
  try {
    // Try pinging content script first (fast path if already injected)
    const response = await sendToContent({ type: "DETECT_SECTION" }).catch(() => null);
    if (response && response.section) {
      highlightDetected(response.section);
    }
  } catch (_) { /* ignore — content not yet loaded */ }
}

function highlightDetected(sec) {
  // Remove glow from all
  document.querySelectorAll(".sec-pill").forEach(p => p.classList.remove("detected-glow"));
  const pill = document.getElementById(`pill-${sec}`);
  if (pill) {
    pill.classList.add("detected-glow");
    detectedHint.classList.remove("hidden");
  }
}

// ─── File Upload ─────────────────────────────────────────────────────────────

jsonFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) readJsonFile(file);
});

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

fileClear.addEventListener("click", (e) => {
  e.stopPropagation(); // don't trigger upload zone click
  clearFile();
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
      chrome.storage.local.set({ answers: parsed, fileName: file.name });
      showFileBadge(file.name);
      setStatus("idle", `Loaded ${Object.keys(parsed).length} answers — ready to fill.`);
      if (isOnFlag) enableButtons();
    } catch (err) {
      setStatus("error", "Invalid JSON file: " + err.message);
    }
  };
  reader.readAsText(file);
}

function showFileBadge(name) {
  uploadIcon.textContent = "✅";
  uploadHint.classList.add("hidden");
  uploadZone.classList.add("has-file");
  fileNameEl.textContent = name;
  fileBadgeWrap.classList.remove("hidden");
}

function clearFile() {
  answers = null;
  chrome.storage.local.remove(["answers", "fileName"]);
  uploadIcon.textContent = "📂";
  uploadHint.classList.remove("hidden");
  uploadZone.classList.remove("has-file");
  fileBadgeWrap.classList.add("hidden");
  fileNameEl.textContent = "";
  jsonFileInput.value = "";
  setStatus("idle", "Upload a JSON file to begin.");
  disableButtons();
}

// ─── Section pill selection ───────────────────────────────────────────────────

sectionGrid.addEventListener("click", (e) => {
  const pill = e.target.closest(".sec-pill");
  if (!pill) return;
  const sec = pill.dataset.sec;
  selectSection(sec);
});

function selectSection(sec) {
  selectedSec = sec;
  document.querySelectorAll(".sec-pill").forEach(p => p.classList.remove("active"));
  const pill = document.getElementById(`pill-${sec}`);
  if (pill) pill.classList.add("active");

  // Update fill button label
  btnFill.textContent = sec === "ALL" ? "▶ Fill All" : `▶ Fill  ${sec}`;
}

// ─── Fill Handlers ────────────────────────────────────────────────────────────

btnFill.addEventListener("click", async () => {
  if (!answers || !activeTabId) return;
  if (selectedSec === "ALL") {
    await runFill("FILL_ALL", null);
  } else {
    await runFill("FILL_SECTION", selectedSec);
  }
});

btnAll.addEventListener("click", async () => {
  if (!answers || !activeTabId) return;
  await runFill("FILL_ALL", null);
});

async function runFill(fillType, section) {
  const label = fillType === "FILL_ALL" ? "all sections" : `section ${section}`;
  setStatus("running", `Filling ${label}…`);
  disableButtons();
  summaryEl.classList.add("hidden");

  // Log separator
  addLogEntry("info", `\n── Fill ${label.toUpperCase()} ── ${new Date().toLocaleTimeString()} ──`);

  try {
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { type: "INJECT_AND_FILL", tabId: activeTabId, answers, fillType, section },
        (res) => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(res);
        }
      );
    });

    if (!response || !response.success) {
      const errMsg = response ? response.error : "No response from content script";
      setStatus("error", "Fill failed: " + errMsg);
      addLogEntry("fail", "✗ Error: " + errMsg);
      enableButtons();
      return;
    }

    renderResults(response.results, section || "ALL");

  } catch (err) {
    setStatus("error", "Error: " + err.message);
    addLogEntry("fail", "✗ Error: " + err.message);
    enableButtons();
  }
}

// ─── Results ──────────────────────────────────────────────────────────────────

function renderResults(results, section) {
  const { filled = [], skipped = [], failed = [], notFound = [] } = results;

  // Status bar
  if (failed.length === 0 && notFound.length === 0) {
    setStatus("ok", `Section ${section}: ${filled.length} fields filled successfully.`);
  } else if (filled.length > 0) {
    setStatus("ok", `Done — ${filled.length} filled · ${notFound.length} not found · ${failed.length} failed`);
  } else {
    setStatus("error", "No fields were filled. Check the log below.");
  }

  // Summary pills
  summaryEl.innerHTML = "";
  if (filled.length)   summaryEl.innerHTML += pill("green",  `✓ ${filled.length} filled`);
  if (skipped.length)  summaryEl.innerHTML += pill("gray",   `– ${skipped.length} skipped`);
  if (notFound.length) summaryEl.innerHTML += pill("orange", `? ${notFound.length} not found`);
  if (failed.length)   summaryEl.innerHTML += pill("red",    `✗ ${failed.length} failed`);
  summaryEl.classList.remove("hidden");

  // Log lines
  for (const f of filled)   addLogEntry("ok",   `✓ ${f.key}: "${String(f.value).substring(0, 50)}"`);
  for (const s of skipped)  addLogEntry("skip", `– ${s.key}: ${s.reason}`);
  for (const n of notFound) addLogEntry("miss", `? ${n.key}: not found — ${n.description}`);
  for (const f of failed)   addLogEntry("fail", `✗ ${f.key}: ${f.error || "fill failed"}`);

  enableButtons();

  // Scroll log to bottom
  logPanel.scrollTop = logPanel.scrollHeight;
}

function pill(color, text) {
  return `<span class="pill pill-${color}">${text}</span>`;
}

// ─── Log ─────────────────────────────────────────────────────────────────────

function addLogEntry(cls, text) {
  logEntries.push({ cls, text });
  // Keep only the last 500 lines to avoid bloat
  if (logEntries.length > 500) logEntries = logEntries.slice(-500);
  chrome.storage.local.set({ logEntries });
  renderLog();
}

function renderLog() {
  if (logEntries.length === 0) {
    logPanel.innerHTML = `<span class="log-empty">No runs yet. Fill a section to see results.</span>`;
    return;
  }
  logPanel.innerHTML = logEntries
    .map(e => `<div class="log-line log-${e.cls}">${escapeHtml(e.text)}</div>`)
    .join("");
  logPanel.scrollTop = logPanel.scrollHeight;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

logClear.addEventListener("click", () => {
  logEntries = [];
  chrome.storage.local.remove("logEntries");
  renderLog();
  summaryEl.classList.add("hidden");
  setStatus("idle", answers ? "Ready to fill." : "Upload a JSON file to begin.");
});

// ─── Status helpers ───────────────────────────────────────────────────────────

function setStatus(state, text) {
  statusDot.className = `status-dot ${state}`;
  statusText.textContent = text;
  statusBar.className = `status-bar ${state}`;
}

function enableButtons() {
  const canFill = !!answers && isOnFlag;
  btnFill.disabled = !canFill;
  btnAll.disabled  = !canFill;
}

function disableButtons() {
  btnFill.disabled = true;
  btnAll.disabled  = true;
}

// ─── Send to content script ───────────────────────────────────────────────────

function sendToContent(message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(activeTabId, message, (res) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(res);
    });
  });
}

// ─── Boot ────────────────────────────────────────────────────────────────────

init();
