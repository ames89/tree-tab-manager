"use strict";

var backgroundport = chrome.runtime.connect({name: "background"});

backgroundport.onDisconnect.addListener(function() {
    console.warn("Background port disconnected. Starting wait-and-reload loop...");
    waitForBackgroundAndReloadView();
});

backgroundport.onMessage.addListener(function getResp(response) {
    console.log(response.command, " handlerPresent:", !!self[response.command], response);

    if(self[response.command]) self[response.command](response); 
    if(false) { 
        msg2view_setLicenseState_valid(response);
        msg2view_setLicenseState_invalid_KeyPresentIdentityIsAccesibleButNotMatchTheLicenseKey(response);
        msg2view_setLicenseState_invalid_KeyPresentButChromeIsNotSignedIn(response);
        msg2view_setLicenseState_invalid_KeyPresentChromeIsSignedInButNoEmailPermission(response);
        msg2view_setLicenseState_invalid_NoLicenseKey(response);

        msg2view_backupStarted_backgroundPageCall(response);
        msg2view_onAuthorizationTokenGranted_backgroundPageCall(response);
        msg2view_onBackupSucceeded_backgroundPageCall(response);
        msg2view_onGdriveAccessRewoked_backgroundPageCall(response);
        msg2view_noConnectionError_backgroundPageCall(response);
        msg2view_backupError_backgroundPageCall(response);
    }

});

function setOptionsFieldAndOnchangeListener(fieldName) {
    getOption(fieldName).then( (value) => {
        document.getElementById(fieldName).checked = !!value;
        document.getElementById(fieldName).onchange = onchange_optionInStorageLocal;
    });
}

function onchange_optionInStorageLocal() {
    setOption(this.id,!!this.checked);
}

setOptionsFieldAndOnchangeListener('doNotAutoscroll');
setOptionsFieldAndOnchangeListener('openOnStatup');    

document.getElementById('oneClickToOpen').checked = !!localStorage['oneClickToOpen'];
document.getElementById('oneClickToOpen').onchange = onchange_oneClickToOpen;

document.getElementById('showBackupNowBtn').checked = !!localStorage['showBackupNowBtn'];
document.getElementById('showBackupNowBtn').onchange = onchange_showBackupNowBtn;

document.getElementById('experimentalLightBackground').checked = !!localStorage['experimentalLightBackground'];
document.getElementById('experimentalLightBackground').onchange = onchange_experimentalLightBackground;


function onchange_experimentalLightBackground() {
    if(this.checked) localStorage['experimentalLightBackground'] = 'true';
    else      delete localStorage['experimentalLightBackground'];

    optionsChanged_notifyAllViews('colors');
}

function onchange_oneClickToOpen() {
    if(this.checked) localStorage['oneClickToOpen'] = 'true';
    else      delete localStorage['oneClickToOpen'];

    optionsChanged_notifyAllViews('oneClickToOpen');
}

function onchange_showBackupNowBtn() {
    if(this.checked) localStorage['showBackupNowBtn'] = 'true';
    else      delete localStorage['showBackupNowBtn'];
    
    optionsChanged_notifyAllViews('showBackupNowBtn');
}

function optionsChanged_notifyAllViews(changedOption) {
    backgroundport.postMessage({request:"request2bkg_optionsChanged_notifyAllViews", changedOption});
}

[].slice.call(document.getElementsByClassName('showMoreContent')).forEach(
    function (item) { item.onclick = onShowMoreClick}
);

function onShowMoreClick(event) {
    var moreContentEl = document.getElementById(event.target.getAttribute('name'));
    if(!moreContentEl) return;

    moreContentEl.style.display='block';
    event.target.style.display='none';
}

function readSessionDataFromUserSelectedFile(callback) {
    readJsonOperationsFromFile(userSelectedFileToOpen, callback);
}

function readSessionDataFromFile(filename, callback) {
    webkitRequestFileSystem(PERSISTENT, 1024*1024, fsReady, callback );

    function fsReady(fs) {
      fs.root.getFile(filename, {create: false}, function(fileEntry) {
        fileEntry.file( function(file) { readJsonOperationsFromFile(file, callback) }, callback );
      }, callback );
    }
}

function readJsonOperationsFromFile(file, callback) {
    var reader = new FileReader();
    reader.onloadend = function(e) {
        try { var operations = JSON.parse(e.target.result); } catch(parseError) { callback(parseError); }
        callback(operations);
    };
    reader.onerror = callback;
    reader.readAsText(file);
}

async function saveCurrentSessionAsFileNow(callback) {
    console.time("= Save Tree Total ====");

    console.time("Serialize Tree Full");


    const exportDataString = await chrome.runtime.sendMessage({request:"message2bkg_getCurrentSessionAsJsonString"});
    
    console.time("Blobify Tree");
    var exportDataBlob = new Blob([exportDataString], { "type" : "application/octet-stream" });
    console.timeEnd("Blobify Tree");
    console.log("data.size:",exportDataBlob.size);

    console.timeEnd("Serialize Tree Full");

    function fsErrorHandler(err){
        console.error('ERROR on file system access. FileError.code:', err['code']);
    }

    window.webkitRequestFileSystem(window.TEMPORARY, exportDataBlob.size+100, fsReady, fsErrorHandler);

    function fsReady(fs){
        fs.root.getFile('tree-exported-'+(new Date()).toDateString().replace(/ /g,'-')+'.tree', {create: true, exclusive: false}, function(fileEntry) {
            console.log('A file ' + fileEntry.name + ' was created successfully.');
            fileEntry.createWriter(function(fileWriter) {
                console.time("Write Data");
                fileWriter.write(exportDataBlob);
                console.timeEnd("Write Data");
                console.timeEnd("= Save Tree Total ====");
                console.log(fileEntry.toURL());

                callback(fileEntry, exportDataBlob);
              }, fsErrorHandler);
        }, fsErrorHandler);
    }
}


var URL =  window.URL || window.webkitURL || window;

document.getElementById('exportToFile').addEventListener('click', exportToFile );
function exportToFile() {
    document.getElementById('exporteBlobUrl').innerHTML = '';


    saveCurrentSessionAsFileNow( function(fileEntry, blob){
        var filename = 'tree-exported-'+(new Date()).toDateString().replace(/ /g,'-')+'.tree';
        var save_link= document.createElementNS("http://www.w3.org/1999/xhtml", "a");

        function click (node) {
            var eventMouseClick = document.createEvent("MouseEvents");
            eventMouseClick.initMouseEvent("click", true, false, window, 0, 0, 0, 0, 0, false, false, false, false, 0, null);
            node.dispatchEvent(eventMouseClick);
        }

        document.getElementById('exporteBlobUrl').innerHTML =
            '<a download="'+filename+'" href="'+fileEntry.toURL()+'">Exported Data  - right click and save it to filesystem by context menu item "Save link as..."</a>';

        save_link.href = URL.createObjectURL(blob);
        save_link.download = filename;
        click(save_link);
    });
}

document.getElementById('viewExportedFile').addEventListener('change', handleFileSelect_viewExportedFile, false);
function handleFileSelect_viewExportedFile(evt) {
    var files = evt.target.files;

    var output = [];
    for (var i = 0, file; file = files[i]; i++)
        {viewExportedFile(file);}
}



function viewExportedFile(file) {
    if (!window.FileReader) {
        console.log("The File APIs are not fully supported in this browser.");
        return;
    }

    var reader = new FileReader();

    reader.onload = function(event) {
        var fileContent = event.target.result;
        var exportDataBlob = new Blob([fileContent], { type: file.type });

        window.webkitRequestFileSystem(window.TEMPORARY, exportDataBlob.size + 100, function(fs) {
            var filePath = 'selectedFile';
            fs.root.getFile(filePath, { create: true, exclusive: false }, function(fileEntry) {
                fileEntry.createWriter(function(fileWriter) {
                    fileWriter.truncate(0);

                    fileWriter.onwriteend = function() {
                        fileWriter.write(exportDataBlob);


                        fileWriter.onwriteend = function() {
                            console.log('File written to filesystem successfully.');

                            viewTree(filePath, file.lastModifiedDate, file.size, true, true);
                        };
                    }

                    fileWriter.onerror = function(err) {
                        console.log('Error while writing to the file:', err);
                    };
                }, fsErrorHandler);
            }, fsErrorHandler);
        }, fsErrorHandler);
    };

    function fsErrorHandler(error) {
        console.log('Filesystem Error:', error);
    }

    reader.readAsText(file);
}

function registerColorOverrideControlsListener(overrideOptionId, colorSelectorId) {
    document.getElementById(overrideOptionId).checked = !!localStorage[overrideOptionId];
    if(localStorage[colorSelectorId]) document.getElementById(colorSelectorId).value = localStorage[colorSelectorId];


    function onchange_listener() {
        if(document.getElementById(overrideOptionId).checked)
            {localStorage[overrideOptionId] = 'true';}
        else
            {delete localStorage[overrideOptionId];}

        localStorage[colorSelectorId] = document.getElementById(colorSelectorId).value;

        optionsChanged_notifyAllViews('colors');
    }

    document.getElementById(overrideOptionId).onchange = onchange_listener;
    document.getElementById(colorSelectorId).onchange = onchange_listener;
}
registerColorOverrideControlsListener('overrideSavedTabColor',   'savedTabTextColor');
registerColorOverrideControlsListener('overrideOpenTabColor',    'openTabTextColor');
registerColorOverrideControlsListener('overrideCurrentTabColor', 'currentTabTextColor');
registerColorOverrideControlsListener('overrideNoteTextColor',   'noteTextColor');



function addHtmlMessage(areaElementId, clearAreaBeforeAdd, htmlMessage) {
    var messagesArea = document.getElementById(areaElementId);
    if(clearAreaBeforeAdd) messagesArea.innerHTML = "";

    var div = document.createElement('div');
    div.innerHTML = htmlMessage;
    while (div.children.length > 0) {
        var lastInsertedElement = messagesArea.insertBefore(div.children[0], null);
    }

    messagesArea.scrollIntoView();

    return lastInsertedElement;
}

function addHeaderWarning(messageHtml) {
    addHtmlMessage('headerWarningMessageArea', false, messageHtml);
    window.scrollTo(0,0);
}

function showIdentityAccessErrorWarning(messageHtml) {
    addHtmlMessage('identityAccessWarningsMessageArea-Backup', false, messageHtml);

}

function clearIdentityAccessErrorWarnings () {
    document.getElementById('identityAccessWarningsMessageArea-Backup').innerHTML = "";

}
function showNoIdentityEmailPermissionGrantedWarning(){
    showIdentityAccessErrorWarning('<div class="mainViewMessage" type="warning">'+
                                        '<span class="mainViewMessageIcon"></span>'+
                                        '<div class="mainViewMessageBody">Warning: Permission to access Chrome Profile email address is not granted. To validate your license key and further configure online backup to your Google Drive account, Tabs Outliner needs access to your Chrome Profile identity and email. Please grant access.</div>'+
                                   '</div>');
}
function showNotSignedInToChromeWarning(){
    showIdentityAccessErrorWarning('<div class="mainViewMessage" type="warning">'+
                                        '<span class="mainViewMessageIcon"></span>'+
                                        '<div class="mainViewMessageBody">Warning: Chrome is not Signed In or Sync is off. <p>Chrome Sign In required to validate your license key and to configure online backup on your Google Drive account. <p>'+
                                        '<br/>Please <button name=signInToChromeBtn>Sign In to Chrome</button> and try again.<br/>If you Signed in <b>please check that Sync is Turned On</b> '+
                                        '<br/>(you can go to the chrome://settings/syncSetup to check Sync status, or click your Chrome profile avator icon in any Chrome window top right corner)'+ 
                                        '<p>Alternatively you can open <b>Sign In to Chrome</b> dialog from Chrome settings, or by clicking the Profile name on the top right of any normal Chrome window (above the tabs strip).</div>'+
                                   '</div>');
    [].slice.call(document.getElementsByName('signInToChromeBtn')).forEach(
        function (item) { item.onclick = signInToChrome }
    );
}
function show401Error(){
    if(document.getElementById('noGdriveAccessGrantedErrorWarning')) return;

    addHeaderWarning(              '<div id=noGdriveAccessGrantedErrorWarning class="mainViewMessage" type="warning">'+
                                        '<span class="mainViewMessageIcon"></span>'+
                                        '<div class="mainViewMessageBody">Backup To Google Drive Currently Disabled! <button id=authorizeBtnInMessage>Authorize Google Drive Access</button> To Enable It.</div>'+
                                   '</div>');

    document.getElementById('authorizeBtnInMessage').onclick = manualAuth_listGdriveFiles;
}
function hide401Error(){
    var message = document.getElementById('noGdriveAccessGrantedErrorWarning');
    if(message) message.parentElement.removeChild(message);
}

function switchToProTab() {
}




function setProTabToLicenseSetState(blockIdToShow, licenseStateValues) {
}

function setBackupTabToLicenseSetState(blockIdToShow) {
    var present = document.getElementById('licenseKeyPresentBackupTabBlock');
    if (present) present.style.display = '';
}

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

async function console_log_licenseKeysLinks(console) {
    var keys = (await chrome.storage.local.get('licenseKeys')).licenseKeys || [];
    keys.forEach(function(key){
        console.log(key);
        console.log("Key Apply URL:");
        console.log(chrome.runtime.getURL('options.html')+'?setkey='+packLicenseKey(key));
    });
}

async function console_log_licenseKey(header) {
    console.log(header);
    console.log("License Keys:");
    await console_log_licenseKeysLinks(console);
    console.log("To Drop License Keys type: localStorage.licenseKeys_ = localStorage.licenseKeys; delete localStorage.licenseKeys; or dropkey()");
}

function getUrlVars() {
    var vars = {};
    var parts = window.location.href.replace(/[?&]+([^=&]+)=([^&]*)/gi, function(m,key,value) {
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

function showBackupNowBtnOnMainToolbar() {
    document.getElementById('showBackupNowBtn').checked = true;
    document.getElementById('showBackupNowBtn').onchange(null);
}

function enableTestButtons() {
    var testButtonsBlock = document.getElementById("testButtonsBlock");
    if (testButtonsBlock) testButtonsBlock.style.display = "";
}


function revalidateLicenseKey() {
    backgroundport.postMessage({request:"request2bkg_checkAndUpdateLicenseStatusInAllViews"});    
}


function enableBackupTrialControls() {
    setBackupTabToLicenseSetState('licenseKeyPresentBackupTabBlock');
    addGapiScript_setAuthToken_listGdriveFiles();

}

var isChromeSignInRequestedFromWarning = false;
function signInToChrome(skipReport) {
    isChromeSignInRequestedFromWarning = true;


    chrome.identity.getAuthToken({'interactive':true, 'scopes':[""]}, function(token) { 
        console.log('##############################');
        alert('Sync is turned off, please turn in on in Chrome profile settings');
    })
}


function setBackupControlsStateToTrialMode(isTrial) {
    setBackupTabToLicenseSetState('licenseKeyPresentBackupTabBlock');
}

var PRO_LICENSE_KEY_VALID = true;

function msg2view_setLicenseState_valid(response) {
    let licenseStateValues = response.licenseStateValues;

    PRO_LICENSE_KEY_VALID = true;
    setProTabToLicenseSetState('licenseKeyValidProTabBlock', licenseStateValues);
    setBackupControlsStateToTrialMode(false);

    addGapiScript_setAuthToken_listGdriveFiles();

    console_log_licenseKey("License Key Valid");

    reportScreeViewIfChanged('Options - Paid');
}

function msg2view_setLicenseState_invalid_KeyPresentIdentityIsAccesibleButNotMatchTheLicenseKey(response) {
    let licenseStateValues = response.licenseStateValues;
    
    setProTabToLicenseSetState('licenseKeyNotMatchUserIdentityProTabBlock', licenseStateValues);
    setBackupControlsStateToTrialMode(false);

    addGapiScript_setAuthToken_listGdriveFiles();

    console_log_licenseKey("License Key does not match User Identity");

    reportScreeViewIfChanged('Options - Key Present - Invalid');
}
    
function msg2view_setLicenseState_invalid_KeyPresentButChromeIsNotSignedIn(response) {
    let licenseStateValues = response.licenseStateValues;
    
    setProTabToLicenseSetState('licenseKeyPresentButChromeIsNotSignedInProTabBlock', licenseStateValues);
    setBackupControlsStateToTrialMode(false);

    addGapiScript_setAuthToken_listGdriveFiles();

    console_log_licenseKey("Key Present - Chrome Is Not Signed In");

    reportScreeViewIfChanged('Options - Key Present - Chrome Is Not Signed In');
}
    
function msg2view_setLicenseState_invalid_KeyPresentChromeIsSignedInButNoEmailPermission(response) {
    let licenseStateValues = response.licenseStateValues;
    
    setProTabToLicenseSetState('licenseKeyPresentButEmailPermissionIsNotGrantedProTabBlock', licenseStateValues);
    setBackupControlsStateToTrialMode(false);

    addGapiScript_setAuthToken_listGdriveFiles();

    console_log_licenseKey("Key Present - Chrome Signed In - No Email Permission");

    reportScreeViewIfChanged('Options - Key Present - Chrome Signed In - No Email Permission');
}

function msg2view_setLicenseState_invalid_NoLicenseKey(response) {
    let licenseStateValues = response.licenseStateValues;
    
    setProTabToLicenseSetState('licenseKeyAbsentProTabBlock');
    setBackupControlsStateToTrialMode(false);

    if(isChromeSignInRequestedFromWarning && licenseStateValues.onSignInChanged_isSignedIn) {
        isChromeSignInRequestedFromWarning = false;


        clearIdentityAccessErrorWarnings();

        chrome.tabs.getCurrent(function(tab) {
            setTimeout( function() {
                chrome.windows.update(tab.windowId, {focused:true}, null);
                chrome.tabs.update(tab.id, {active:true}, null);
            }, 3000);
        });

        alert('Chrome has been successfully Signed In.\n\nYou can now continue Tabs Outliner purchase process.');
    }

    console.log("No License Key present; try localStorage.licenseKeys = localStorage.licenseKeys_; or returnkey()");

    reportScreeViewIfChanged('Options - Free');
}

function dropInvalidLicenseKey() {
    dropkey();
}

function dropkey() {
    localStorage.licenseKeys_ = localStorage.licenseKeys; delete localStorage.licenseKeys;
    chrome.storage.sync.remove('licenseKeys');

    backgroundport.postMessage({request:"request2bkg_checkAndUpdateLicenseStatusInAllViews"});    
}



function returnkey() {
    localStorage.licenseKeys = localStorage.licenseKeys_
}

var lastSeenScreen;
function reportScreeViewIfChanged(screenName) {
    if(screenName != lastSeenScreen) {
        lastSeenScreen = screenName;
    }
}

async function getOption(optionName) {
    return (await chrome.storage.local.get(optionName))[optionName];
}

function setOption(optionName, value) {
    return chrome.storage.local.set({ [optionName]: value });
}

function testSetAllOldLocalStorageOptions() {
    localStorage['relateNewTabToOpener']            = true;
    localStorage['openTabsOutlinerInLastClosedPos'] = true;
    localStorage['openOnStatup']                    = true;
    localStorage['doNotAutoscroll']                 = true;
    localStorage['openSavedWindowsInOriginalPos']   = true;
}

console.log("Type enableTestButtons() for messages tests");
console.log("Use Account Permissions to test rewoked access to GDrive");
console.log("dropEmailPermission() to test rewoked access to email");



processUrlSetKeyCommand();

backgroundport.postMessage({request:"request2bkg_checkAndUpdateLicenseStatusInAllViews"});



