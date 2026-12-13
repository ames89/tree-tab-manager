"use strict";

function getArrayFromLocalStorage(arrayName) {
    try {
        var r = JSON.parse(localStorage[arrayName]);
    } catch(e) {
        r = [];
    }

    return r;
}

function packLicenseKey(keyObj) {
    return encodeURIComponent(btoa( JSON.stringify(keyObj) ));
}

function getUrlVars(href) {
    var vars = {};
    var parts = href.replace(/[?&]+([^=&]+)=([^&]*)/gi, function(m,key,value) {
        vars[key] = value;
    });
    return vars;
}

function processUrlSetKeyCommand() {
    var urlVars = getUrlVars();
    if(urlVars['setkey']) {
       
        chrome.runtime.sendMessage({request:"message2bkg_setLicenseKey", key:urlVars['setkey']})
        .then( (isKeyValid) => {
            if(!isKeyValid) setTimeout(function(){alert("Submitted Pro License Key is not valid.\n\nIf you feel that you see this message by mistake please contact support@tabsoutliner.com")},100);
        });

        showBackupNowBtnOnMainToolbar();
    }
}

function importOptionFromLocalStorage(fieldName) {
    if(localStorage[fieldName])
        {chrome.storage.local.set({ [fieldName]: true });}
}

function importSettingsFromLocalStorage() {
    try {
        var keys = getArrayFromLocalStorage('licenseKeys');
        if(keys && keys.length) console.log("Upgrade to manifest v3 - Keys found");
        keys.forEach(function(key){
            console.log("Key --------");
            console.log(key);
            console.log(key.serial);

            let hrefWithSetKeycommand = chrome.runtime.getURL('options.html')+'?setkey='+packLicenseKey(key);
            console.log("Key Apply URL:");
            console.log(hrefWithSetKeycommand);
            let keyFromHref = getUrlVars(hrefWithSetKeycommand)['setkey'];
            if(keyFromHref) 
                {chrome.runtime.sendMessage({request:"message2bkg_setLicenseKey", key:keyFromHref})}
        });
    } catch(e) {
        console.error(e);
    }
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
