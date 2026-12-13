"use strict";

function importOptionFromLocalStorage(fieldName) {
    if(localStorage[fieldName])
        {chrome.storage.local.set({ [fieldName]: true });}
}

function importSettingsFromLocalStorage() {
    localStorage['relateNewTabToOpener'] = true;
    importOptionFromLocalStorage('relateNewTabToOpener');

    importOptionFromLocalStorage('openTabsOutlinerInLastClosedPos');

    importOptionFromLocalStorage('openOnStatup');    

    importOptionFromLocalStorage('doNotAutoscroll');    

    importOptionFromLocalStorage('openSavedWindowsInOriginalPos');      
}

function waitForBackgroundAndReloadView() {
    if (!chrome.runtime || !chrome.runtime.id) {
        console.error("Extension context is invalidated. Cannot reconnect.");
        return;
    }

    chrome.runtime.sendMessage({request: "message2bkg_ping"}, function(response) {
        if (chrome.runtime.lastError) {
            console.log("Background is starting... (" + chrome.runtime.lastError.message + "). Retrying in 1s...");
            setTimeout(waitAndReload, 500);
        } else if (response === "pong") {
            console.log("Background is fully ready! Reloading view...");
            window.location.reload();
        } else {
            console.log("Background is running, but database is still loading... Retrying in 1s...");
            setTimeout(waitAndReload, 500);
        }
    });
}

if(!localStorage['localStorageOptionsOnManifestV3UpgradeImportDone']) {
    console.log("Upgrade to manifest v3 - import settings from localStorage started");

    importSettingsFromLocalStorage();

    localStorage['localStorageOptionsOnManifestV3UpgradeImportDone'] = true;
}
