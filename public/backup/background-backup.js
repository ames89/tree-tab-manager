var backupOperationInitiatorId_ = null;
var rapidClicksChecker_seriesStartTime;
function performGdriveBackup(backupOperationInitiatorId){
    backupOperationInitiatorId_ = backupOperationInitiatorId;

    if(rapidClicksChecker_seriesStartTime + 5*1000 > Date.now()) return;
    rapidClicksChecker_seriesStartTime = Date.now();

    callBackupStarted_ForAllViews(false);

    console.log("performGdriveBackup()");

    setAuthToken_backupTreeToGdrive();


}


function setAuthToken_backupTreeToGdrive() {
    chrome.identity.getAuthToken({ 'interactive': false }, function(token) {
        if(token) {
            backupTreeToGdrive(!!backupOperationInitiatorId_);
        } else {
            console.error("Auth token undefined. chrome.runtime.lastError:", chrome.runtime.lastError);

            authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews();

        }
    });


}

function getTreeDataForGdriveBackup() {
    return JSON.stringify( serializeActiveSessionToOperations() );
}
function backupTreeToGdrive(isBackupUserInitiated) {
    console.log("Start GDrive backup");

    listFile( function(fileIdToOverwrite) {
        insertFileInApplicationDataFolderOnGdrive(fileIdToOverwrite, getTreeDataForGdriveBackup(), isBackupUserInitiated)
    });
}

function authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews(){
    chrome.identity.getAuthToken({ 'interactive': false }, function(token) {
        if(token)
            {chrome.identity.removeCachedAuthToken( { token } );}
        else
            {chrome.runtime.lastError;}

        callOnGdriveAccessRewoked_ForAllViews();
    });
}

function maxNumberOfBackupFilesToKeep() {

    return 30;
}

function isTabsOutlinerBackupFile(item) {
    return item['title'].indexOf(BACKUP_FILENAME) >= 0;
}

function by_modifiedDate(a, b) {
    return (new Date(b['modifiedDate'])).getTime() - (new Date(a['modifiedDate'])).getTime();
}

async function getAuthToken() {
    return new Promise((resolve, reject) => {
      chrome.identity.getAuthToken({ interactive: false }, function(token) {
        if (chrome.runtime.lastError || !token) {
          authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews();
          reject(chrome.runtime.lastError);
        } else {
          resolve(token);
        }
      });
    });
}
  
  
async function listFile(callback) {
    try {
      const token = await getAuthToken();
  
      const response = await fetch('https://www.googleapis.com/drive/v2/files?q=%27appdata%27+in+parents&maxResults=1000', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`, 
          'Accept': 'application/json'
        }
      });
  
      if (!response.ok) {
        if(response.status == 401) {
            authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews();
            console.error('Failed to fetch files - authorization to access gdrive is not longer valid, need request it again', response);
          }          
        throw new Error(`Error: ${response.statusText}`);
      }
    
  
      const data = await response.json();
  
      if (data.items) {
        const ourBackupFiles = data.items.filter(isTabsOutlinerBackupFile);
        let oldestFileItemId = null;
  
        if (ourBackupFiles.length >= maxNumberOfBackupFilesToKeep()) {
          ourBackupFiles.sort(by_modifiedDate);
          oldestFileItemId = ourBackupFiles.pop().id;
        }
  
        callback(oldestFileItemId);
      } else {
        console.error("ERROR obtaining list of backup files from Gdrive", data);
        onGdriveOperationError(data);
      }
    } catch (error) {
      console.error('Failed to list files:', error);
      callBackupError_ForAllViews(backupOperationInitiatorId_, error);
      onGdriveOperationError(error);
    }
}

async function insertFileInApplicationDataFolderOnGdrive(fileIdToOverwrite, data, isBackupUserInitiated) {
    callBackupStarted_ForAllViews(true);
  
    const storageData = await chrome.storage.local.get({ 'machineLabel': "" });
  
    const description = JSON.stringify({
      'machineLabel': storageData.machineLabel,
      'manual': !!isBackupUserInitiated
    });
  
    const metadata = {
      'title': BACKUP_FILENAME,
      'mimeType': 'application/json',
      'parents': [{ 'id': "appdata" }],
      description
    };
  
    
    const boundary =   '-------314159265358979323846';
    
    const delimiter = "\r\n--" + boundary + "\r\n";
    const closeDelimiter = "\r\n--" + boundary + "--";
    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      data +
      closeDelimiter;
 
  
    const url = fileIdToOverwrite
      ? `https://www.googleapis.com/upload/drive/v2/files/${fileIdToOverwrite}?uploadType=multipart&uploadType=multipart`
      : 'https://www.googleapis.com/upload/drive/v2/files?uploadType=multipart&uploadType=multipart';

    const method = fileIdToOverwrite ? 'PUT' : 'POST';
  
    try {
      const token = await getAuthToken();
  
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': `multipart/mixed; boundary="${boundary}"`,
        },
        body: multipartRequestBody
      });
  
      if (!response.ok) {
        if(response.status == 401) {
            backgroundport.postMessage({request:"request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews"});
            console.warning('Failed to fetch files - authorization to access gdrive is not longer valid, need request it again', response);
        }
        if(response.status == 400) {
        }          

        throw new Error(`Error: ${response.statusText}`);
      }
  
      chrome.storage.local.set({ 'gdriveLastSuccessfulBackupTime': Date.now() });
      callBackupSucceeded_ForAllViews();
      console.log("GDrive backup succeeded");
  
    } catch (error) {
      console.error('Error File Upload', error);
      onGdriveOperationError(error);
    }
  }
  












function onGdriveOperationError(reason) {




    if     (reason['error'] && reason['error']['code'] ==  -1) callNoConnectionError_ForAllViews(backupOperationInitiatorId_);
    else if(reason['error'] && reason['error']['code'] == 401) authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews();
    else                                                       callBackupError_ForAllViews(backupOperationInitiatorId_, reason['error'] && reason['error']['code'], reason['error'] && reason['error']['message']);

}

var isGdriveBackupSchedulerActive = false;

function activateGdriveBackupScheduler() {
    if(isGdriveBackupSchedulerActive) return;

    isGdriveBackupSchedulerActive = true;
    runGdriveBackupScheduler();
}

function runGdriveBackupScheduler() {
    if(!isGdriveBackupSchedulerActive) return;

    setTimeout(runGdriveBackupScheduler, (24 * 60 * 60 * 1000));

    isTimeForNextAutomaticGdriveBackup().then( (itsTime) => { if(itsTime) performGdriveBackup(null) } );

    updatePassedTimeFromLastSuccesfulBackupIndicators();
}

async function isTimeForNextAutomaticGdriveBackup() {
    var backupFrequence = (24 * 60 * 60 * 1000);
    
    var lastBackupToDriveTime = Number((await chrome.storage.local.get('gdriveLastSuccessfulBackupTime')).gdriveLastSuccessfulBackupTime || 0);

    return Date.now() >= (lastBackupToDriveTime + backupFrequence);
}

function updatePassedTimeFromLastSuccesfulBackupIndicators() {
    chrome.storage.local.get('gdriveLastSuccessfulBackupTime')
    .then((data) => {
        var lastBackupToDriveTime = Number(data.gdriveLastSuccessfulBackupTime || 0);
        callUpdateBackupIndicator_ForAllViews(lastBackupToDriveTime);
    }); 
}

function callUpdateBackupIndicator_ForAllViews(gdriveLastSuccessfulBackupTime) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_updateBackupIndicator_backgroundPageCall', gdriveLastSuccessfulBackupTime});
}
function callBackupSucceeded_ForAllViews() {
    viewsCommunicationInterface.postMessageToAllViews({command: 'msg2view_onBackupSucceeded_backgroundPageCall'});
}
function callOnGdriveAccessRewoked_ForAllViews() {
    viewsCommunicationInterface.postMessageToAllViews({command: 'msg2view_onGdriveAccessRewoked_backgroundPageCall'});
}
function callOnAuthorizationTokenGranted_ForAllViews() {
    viewsCommunicationInterface.postMessageToAllViews({command: 'msg2view_onAuthorizationTokenGranted_backgroundPageCall'});
}
function callBackupStarted_ForAllViews(isUploadStartedPhase) {
    viewsCommunicationInterface.postMessageToAllViews({command: 'msg2view_backupStarted_backgroundPageCall', isUploadStartedPhase});
}

function callNoConnectionError_ForAllViews(userInitiatedOperation) {
    viewsCommunicationInterface.postMessageToAllViews({command: 'msg2view_noConnectionError_backgroundPageCall', userInitiatedOperation});
}
function callBackupError_ForAllViews(userInitiatedOperation, errorCode, errorMessage) {
    viewsCommunicationInterface.postMessageToAllViews({
        command: 'msg2view_backupError_backgroundPageCall',
        userInitiatedOperation,
        errorCode,
        errorMessage
    });
}

var authTokenGranted_notifyAllOpenedViews = callOnAuthorizationTokenGranted_ForAllViews;

var authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews = authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews;

var BACKUP_FILENAME = "tabsoutlinerbackup.json";




checkAndUpdateLicenseStatusInAllViews();