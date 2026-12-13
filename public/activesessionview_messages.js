"use strict";

var to_messages = to_messages || {};

to_messages.MessageType = {
    INFO:    'info',
    WARNING: 'warning',
    ERROR:   'error'
};
to_messages.messageTypesPriorities = ['info', 'warning', 'error'];

to_messages.mainViewMessageTemplates = { 'info':'<div class="mainViewMessage" type="info">'+
                                                   '<span class="mainViewMessageIcon"></span>'+
                                                   '<a class="mainViewMessageRemoveBtn" href="#" title="Remove">Remove</a>'+
                                                   '<div class="mainViewMessageBody">Message Text</div>'+
                                                '</div>',
                                         'warning':'<div class="mainViewMessage" type="warning">'+
                                                       '<span class="mainViewMessageIcon"></span>'+
                                                       '<a class="mainViewMessageRemoveBtn" href="#" title="Remove">Remove</a>'+
                                                       '<div class="mainViewMessageBody">Message Text</div>'+
                                                   '</div>',
                                         'error':'<div class="mainViewMessage" type="error">'+
                                                       '<span class="mainViewMessageIcon"></span>'+
                                                       '<a class="mainViewMessageRemoveBtn" href="#" title="Remove">Remove</a>'+
                                                       '<div class="mainViewMessageBody">Message Text</div>'+
                                                  '</div>'
                                       };

to_messages.MessageManager = function() {
    this.activeSessionMessages = [];
};

to_messages.appendHtml = function(parent, reference, str) {
    var div = document.createElement('div');
    div.innerHTML = str;
    while (div.children.length > 0) {
        var lastInsertedElement = parent.insertBefore(div.children[0], reference);
    }

    return lastInsertedElement;
};

to_messages.addMessageDomToMainViewStack = function(messageParams) {


    var mainViewStack = document.getElementById('mainViewMessagesStack');

    var folowingElement = null;


    var insertedMessage = this.appendHtml(mainViewStack, folowingElement, to_messages.mainViewMessageTemplates[messageParams.messageType]);

    if(messageParams.messageTextHtml) insertedMessage.querySelector('.mainViewMessageBody').innerHTML = messageParams.messageTextHtml;

    insertedMessage.querySelector('.mainViewMessageRemoveBtn').onclick = messageParams.closeCallback.bind(undefined, messageParams) || function(event) {
        event.srcElement.parentElement.parentElement.removeChild(event.srcElement.parentElement);
    };

    if(messageParams.messageClickCallback) {
        insertedMessage.onclick = messageParams.messageClickCallback;
        insertedMessage.style.cursor = 'pointer';
    }
};

to_messages.messages_stack = [];
to_messages.messages = {};
to_messages.regMessage = function(messageParameters) {
    this.messages_stack.push(messageParameters);
    this.messages[messageParameters.localStorageFlagsPrefix] = messageParameters;
};


to_messages.regMessage({localStorageFlagsPrefix:'warning_chrome_is_not_signed_in',
                        messageType:to_messages.MessageType.WARNING,
                        messageTextHtml:'Chrome Sign-In is required for Google Drive backup. Please Sign in to Chrome to enable it.<br><br>'+
                                        'In case you feel that this message appears because of some bug, please contact support@tabsoutliner.com',
                        closeCallback:onMessageClose_hide_and_timestamp,
                        timePeriodToNotDisturbAfterClose:1 * (24 * 60 * 60 * 1000) });

to_messages.regMessage({localStorageFlagsPrefix:'warning_gdrive_access_is_not_authorized',
                        messageType:to_messages.MessageType.WARNING,
                        messageTextHtml:'Backup To Google Drive Currently Disabled! Authorize Google Drive Access In <a target="_blank" href="'+chrome.runtime.getURL('options.html')+'" role="button">Tabs Outliner Options</a> To Enable It.',
                        closeCallback:onMessageClose_hide});

to_messages.regMessage({localStorageFlagsPrefix:'test_info',
                        messageType:to_messages.MessageType.INFO,
                        messageTextHtml:"Test Info",
                        closeCallback:null});

to_messages.regMessage({localStorageFlagsPrefix:'test_warning',
                        messageType:to_messages.MessageType.WARNING,
                        messageTextHtml:"Test Warning",
                        closeCallback:null});

to_messages.regMessage({localStorageFlagsPrefix:'test_error',
                        messageType:to_messages.MessageType.ERROR,
                        messageTextHtml:"Test Error",
                        closeCallback:null});

to_messages.rerenderMessages = function(){
    var mainViewMessagesStack = document.getElementById('mainViewMessagesStack');
    mainViewMessagesStack.innerHTML = "";

    var isNoMessagesVisible = true;
    for(var i = 0; i < this.messages_stack.length; i++) {
        var message = this.messages_stack[i];

        if(localStorage['message_'+message.localStorageFlagsPrefix]) {
            this.addMessageDomToMainViewStack(message);
            isNoMessagesVisible = false;
        }
    }
    mainViewMessagesStack.style.padding = isNoMessagesVisible ? "0px" : "";
};

to_messages.showMessage = function(key){
    localStorage['message_'+key] = 'on';
    this.rerenderMessages();
};
to_messages.hideMessage = function(key){
    delete localStorage['message_'+key];
    this.rerenderMessages();
};

function onMessageClose_hide_and_timestamp(messageParams, event) {
    localStorage['message_'+messageParams.localStorageFlagsPrefix+'_closeTimeStamp'] = Date.now();
    to_messages.hideMessage(messageParams.localStorageFlagsPrefix);

    event.stopPropagation();
}

function onMessageClose_hide(messageParams, event) {
    to_messages.hideMessage(messageParams.localStorageFlagsPrefix);
}

function isNotRecentlyInstalled() {
    var installDate = new Date(Number(localStorage['install']) || 0);
    var daysAfterInstall = Math.abs(installDate.getTime() - Date.now()) / (24*60*60*1000);

    return daysAfterInstall > 2;
}

function showMessage_IfEnoughTimePassedFromLastClose(messageParams) {
    var timePeriodToNotDisturbAfterClose = messageParams.timePeriodToNotDisturbAfterClose;

    var lastCloseTime = parseInt(localStorage['message_'+messageParams.localStorageFlagsPrefix+'_closeTimeStamp']);

    if(lastCloseTime && lastCloseTime > Date.now()) lastCloseTime = NaN;

    if(!lastCloseTime || ((lastCloseTime + timePeriodToNotDisturbAfterClose) < Date.now() ) ) {
        to_messages.showMessage(messageParams.localStorageFlagsPrefix);
        return true;
    }

    return false;
}

function showChromeIsNotSignedInWarning_IfEnoughTimePassedFromLastClose() {
    return showMessage_IfEnoughTimePassedFromLastClose(to_messages.messages['warning_chrome_is_not_signed_in']);
}

function hideAllLicenseRelatedWarnings() {
    to_messages.hideMessage('warning_chrome_is_not_signed_in');
}

function msg2view_setLicenseState_valid(response) {
    let licenseStateValues = response.licenseStateValues;

    hideAllLicenseRelatedWarnings();

    setProMode();

    ga_reportScreeViewIfChanged('Main View - Paid');
}
function msg2view_setLicenseState_invalid_KeyPresentIdentityIsAccesibleButNotMatchTheLicenseKey(response) {
    let licenseStateValues = response.licenseStateValues;

    hideAllLicenseRelatedWarnings();

    setProMode();

    ga_reportScreeViewIfChanged('Main View - Paid');
}
function msg2view_setLicenseState_invalid_KeyPresentButChromeIsNotSignedIn(response) {
    let licenseStateValues = response.licenseStateValues;

    hideAllLicenseRelatedWarnings();

    showChromeIsNotSignedInWarning_IfEnoughTimePassedFromLastClose();

    setProMode();

    ga_reportScreeViewIfChanged('Main View - Paid');
}
function msg2view_setLicenseState_invalid_KeyPresentChromeIsSignedInButNoEmailPermission(response) {
    let licenseStateValues = response.licenseStateValues;

    hideAllLicenseRelatedWarnings();

    setProMode();

    ga_reportScreeViewIfChanged('Main View - Paid');
}
function msg2view_setLicenseState_invalid_NoLicenseKey(response) {
    let licenseStateValues = response.licenseStateValues;

    hideAllLicenseRelatedWarnings();

    setProMode();

    ga_reportScreeViewIfChanged('Main View - Paid');
}

var lastSeenScreen;
function ga_reportScreeViewIfChanged(screenName) {
    if(screenName != lastSeenScreen) {
        lastSeenScreen = screenName;
    }
}

function backupNowBtn_showBackupInProgressState(){
    var backupNowBtn = document.getElementById('backupNowButton');

    backupNowBtn.innerHTML = '<div id="backupInProgressIndicator">'+
                                '<div id="squaresWaveG_1"></div>'+
                                '<div id="squaresWaveG_2"></div>'+
                                '<div id="squaresWaveG_3"></div>'+
                                '<div id="squaresWaveG_4"></div>'+
                                '<div id="squaresWaveG_5"></div>'+
                                '<div id="squaresWaveG_6"></div>'+
                                '<div id="squaresWaveG_7"></div>'+
                                '<div id="squaresWaveG_8"></div>'+
                                '<div id="squaresWaveG_9"></div>'+
                                '<div id="squaresWaveG_10"></div>'+
                             '</div>';
}

function backupNowBtn_showBackupState(stateStyle){
    var backupNowBtn = document.getElementById('backupNowButton');
    backupNowBtn.innerHTML = '<div id='+stateStyle+'></div>';
}

function isbackupNowBtnInRecentlySuccededState(){
    return !!document.getElementById('backupRecentlySucceededIndicator');
}

function msg2view_updateBackupIndicator_backgroundPageCall(response) {
    let gdriveLastSuccessfulBackupTime = response.gdriveLastSuccessfulBackupTime;
    if(isbackupNowBtnInRecentlySuccededState() && (gdriveLastSuccessfulBackupTime + (1 * 60 * 60 * 1000) ) < Date.now())
        {backupNowBtn_showBackupState('backupSomeTimeAgoSucceededIndicator');}

}
function msg2view_backupStarted_backgroundPageCall(response) {
    let isUploadStartedPhase = response.isUploadStartedPhase;
    backupNowBtn_showBackupInProgressState();
}
function msg2view_onAuthorizationTokenGranted_backgroundPageCall(response) {
    to_messages.hideMessage('warning_gdrive_access_is_not_authorized');
}
function msg2view_onBackupSucceeded_backgroundPageCall(response) {
    backupNowBtn_showBackupState('backupRecentlySucceededIndicator');
}
function msg2view_onGdriveAccessRewoked_backgroundPageCall(response) {
    to_messages.showMessage('warning_gdrive_access_is_not_authorized');
    backupNowBtn_showBackupState('backupFailedIndicator');
}
function msg2view_noConnectionError_backgroundPageCall(response) {
    let operationInitiatorId = response.operationInitiatorId;
    alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, "A network error occurred, and the request could not be completed. Check your Internet connection.");
    backupNowBtn_showBackupState('backupFailedIndicator');
}
function msg2view_backupError_backgroundPageCall(response) {
    let operationInitiatorId = response.operationInitiatorId;
    let errorCode = response.errorCode;
    let errorMessage = response.errorMessage;
    alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, 'Error during Backup operation, try again later. Error message returned by the server:' + errorMessage + '; Error code:' + errorCode);
    backupNowBtn_showBackupState('backupFailedIndicator');
}


function alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, errorMessage) {
    if(operationInitiatorId == backupOperationId_) setTimeout(function(){alert(errorMessage)},1);
}

backgroundport.postMessage({request:"request2bkg_checkAndUpdateLicenseStatusInAllViews"});
