# LCA Form AutoFill — Chrome Extension

Automatically fills the **DOL FLAG / iCERT LCA ETA-9035E** form from a JSON answers file.

---

## Installation

### 1. Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `lca-autofill-extension` folder
5. The extension icon (blue document) will appear in your toolbar

---

## Usage

### Step 1 — Prepare your JSON answers file

Your JSON file must use the exact key format `"A.1"`, `"B.5"`, etc.
Example:
```json
{
  "A.1": "H-1B",
  "B.1": "Software Engineer",
  "C.1": "Test Corporation LLC"
}
```

Empty strings (`""`) are **skipped** — existing form values are not cleared.

### Step 2 — Navigate to the FLAG portal

Go to **https://flag.dol.gov** and open the LCA form you want to fill.
The extension only activates on `flag.dol.gov` pages.

### Step 3 — Open the extension popup

Click the blue document icon in the Chrome toolbar.

### Step 4 — Upload your JSON file

Click the upload zone or drag your JSON file onto it.
The extension saves the file in Chrome's local storage so you don't need to re-upload every time you open the popup.

### Step 5 — Fill the form

- **Fill Section** — fills only the fields for the currently selected section.
  Use this for step-by-step filling (safest approach).
- **Fill All Sections** — attempts to fill every section at once.
  Best used after confirming individual sections work correctly.

The extension will **never submit the form** — you must click Submit yourself after reviewing.

### Step 6 — Review the log

After filling, the popup shows a summary:
- ✓ **Filled** — field found and value applied
- – **Skipped** — empty value in JSON or signature field
- ? **Not found** — field could not be located in the DOM (see troubleshooting)
- ✗ **Failed** — field found but value could not be set

---

## Field Key Reference

| Key    | Section | Description                          |
|--------|---------|--------------------------------------|
| A.1    | A       | Visa classification (radio)          |
| B.1    | B       | Job title                            |
| B.2    | B       | SOC code (typeahead)                 |
| B.3    | B       | SOC title (typeahead)                |
| B.4    | B       | Full-time position (radio Yes/No)    |
| B.5    | B       | Employment begin date (MM/DD/YYYY)   |
| B.6    | B       | Employment end date (MM/DD/YYYY)     |
| B.7–B.7f | B    | Worker count breakdown               |
| C.1–C.13 | C    | Employer information                 |
| D.1–D.14 | D    | Point of contact information         |
| E.1–E.19 | E    | Attorney / agent information         |
| F.1–F.14d| F    | Employment and wage information      |
| G.1    | G       | Labor condition acknowledgment       |
| H.1–H.2| H       | H-1B additional employer statements  |
| J.6    | J       | LCA preparation date                 |
| K.1–K.5| K       | Preparer information                 |

Fields marked `skip` in the registry (signatures, auto-populated fields) are never touched.

---

## Troubleshooting

### "Element not found" for many fields

The FLAG portal occasionally updates its HTML structure. When this happens:

1. Open DevTools (F12) on the form page
2. Inspect the field that wasn't found
3. Note its `id`, `name`, or label text
4. Update the corresponding entry in `field-registry.js` with the correct selector

Example — fixing a field:
```js
"C.1": {
  section: "C",
  type: "text",
  description: "Employer legal business name",
  strategies: [
    { by: "id",   value: "new-id-from-devtools" },   // ← add this
    { by: "label", value: "Legal Business Name" },
    { by: "name",  value: "employerName" },
  ]
}
```

### Typeahead fields (SOC code / title) not filling

The FLAG portal's typeahead for SOC fields can be slow. If the suggestion list doesn't appear:
1. Manually type the first few characters in the SOC field
2. Wait for the dropdown
3. Then use the extension to fill the remaining fields

### Radio button not selecting the right option

Radio values are matched by label text. If the label on the FLAG portal doesn't match the value in your JSON (e.g. form says "Yes, full-time" but JSON has "Yes"), update the JSON value to match the exact label text visible on the form.

### React/Angular forms not updating

The extension fires native `input` and `change` events using the React native setter trick. If a specific field still doesn't react, open the console and run:

```js
document.querySelector('#field-id').dispatchEvent(new Event('blur', {bubbles:true}));
```

---

## Security & Privacy

- All data stays **on your machine** — nothing is sent to any server
- JSON answers are stored only in Chrome's `local` storage (not synced)
- The extension only has access to `flag.dol.gov` pages
- No form is ever auto-submitted

---

## File Structure

```
lca-autofill-extension/
├── manifest.json       ← Extension config (MV3)
├── background.js       ← Service worker (script injection relay)
├── content.js          ← Form filling engine (injected into FLAG pages)
├── field-registry.js   ← All field → DOM selector mappings
├── popup.html          ← Extension popup UI
├── popup.js            ← Popup logic
├── README.md           ← This file
└── icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```
