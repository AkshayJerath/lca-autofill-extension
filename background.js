/**
 * LCA AutoFill — Background Service Worker (Manifest V3)
 *
 * Responsibilities:
 *  - Open the side panel when the toolbar icon is clicked.
 *  - Inject field-registry.js + content.js before sending fill messages.
 */

// Open side panel when toolbar icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "INJECT_AND_FILL") {
    const { tabId, answers, fillType, section } = message;

    // Step 1: inject field-registry.js so FIELD_REGISTRY is available
    chrome.scripting.executeScript(
      { target: { tabId }, files: ["field-registry.js"] },
      () => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            error: "Failed to inject registry: " + chrome.runtime.lastError.message,
          });
          return;
        }

        // Step 2: inject content.js so the message listener is always present
        // (MV3 content scripts don't survive page navigations automatically)
        chrome.scripting.executeScript(
          { target: { tabId }, files: ["content.js"] },
          () => {
            if (chrome.runtime.lastError) {
              sendResponse({
                success: false,
                error: "Failed to inject content script: " + chrome.runtime.lastError.message,
              });
              return;
            }

            // Step 3: send the fill message — content script is now guaranteed to be listening
            chrome.tabs.sendMessage(
              tabId,
              { type: fillType, answers, section },
              (response) => {
                if (chrome.runtime.lastError) {
                  sendResponse({
                    success: false,
                    error: chrome.runtime.lastError.message,
                  });
                } else {
                  sendResponse(response);
                }
              }
            );
          }
        );
      }
    );

    return true; // async
  }
});
