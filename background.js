chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

    if (message.action === "capture-visible-tab") {

        chrome.tabs.captureVisibleTab(null, { format: "png" }, (dataUrl) => {

            sendResponse({ screenshot: dataUrl });
        });

        return true;
    }
});