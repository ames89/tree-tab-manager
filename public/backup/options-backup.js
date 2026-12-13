var BACKUP_FILENAME = "tabsoutlinerbackup.json";



function insertAfter(referenceElement, newElement)  {
    referenceElement.parentNode.insertBefore(newElement, referenceElement.nextSibling);
}

function getHtmlElementById(elementId) {
    return document.getElementById(elementId);
}

function deleteChildNodes(elementId) {
    var elem = document.getElementById(elementId);
    if(elem) elem.innerHTML = '';
}

function deleteElementFromPage(elementId) {
    var elem = document.getElementById(elementId);
    if(elem) elem.parentNode.removeChild(elem);
}

function createElement(type, atributes) {
    var elem = document.createElement(type);
    for (a in atributes || {})
        {elem[a] = atributes[a];}
    return elem;
}

function hideHtmlElement(elementId) {
    var elem = getHtmlElementById(elementId);
    if(elem) elem.style.display = 'none';
}

function showHtmlElement(elementId) {
    var elem = getHtmlElementById(elementId);
    if(elem) elem.style.display = null;
}




const nullthrows = (v) => {
    if (v == null) throw new Error("it's a null");
    return v;
}

function injectCode(src) {
    const script = document.createElement('script');
    script.src = src;
    script.onload = function() {
        console.log("script injected");
        this.remove();
    };

    nullthrows(document.head || document.documentElement).appendChild(script);
}

function addGapiScript_setAuthToken_listGdriveFiles() {

    setAuthToken_listGdriveFiles(false);
}

function manualAuth_listGdriveFiles(event) {
    event.target.innerText = "Please Wait For Authorize Popup and grant access...";

    setAuthToken_listGdriveFiles(true);
}


function setAuthToken_listGdriveFiles(interactive) {

    chrome.identity.getAuthToken({ 'interactive': !!interactive }, function(token) {
        if(token) {
            backgroundport.postMessage({request:"request2bkg_authTokenGranted_notifyAllOpenedViews"});

            hideAuthorizeGdriveAccessControls();

            async_listGdriveBackups();
        } else {
            console.error("Auth token undefined. chrome.runtime.lastError:", chrome.runtime.lastError);

            if(interactive) alert("Error: " + chrome.runtime.lastError.message);
            backgroundport.postMessage({request:"request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews"});

        }
    });
}

function show401Error_showAuthorizeGdriveAccessControls(){
    show401Error();
    showAuthorizeGdriveAccessControls();
    deleteChildNodes("gdriveBackupsListTable");
}

function showAuthorizeGdriveAccessControls() {
    document.getElementById("authorizeButton").innerText = originalAuthorizeButtonText;
    showHtmlElement("authorizeDiv");
}

function hideAuthorizeGdriveAccessControls() {
    hideHtmlElement("authorizeDiv");
}

function setAuthToken_deleteGdriveBackup(fileId, continueCallback) {
    chrome.identity.getAuthToken({ 'interactive': true }, function(token) {
        if(token) {
            deleteGdriveBackup(fileId, continueCallback);
        } else {
            console.error("Auth token undefined. chrome.runtime.lastError:", chrome.runtime.lastError);
            backgroundport.postMessage({request:"request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews"});
        }
    });
}

function deleteGdriveBackup(fileId, continueCallback) {


    async_deleteFile(fileId, continueCallback);
}

async function async_getAuthToken() {
    return new Promise((resolve, reject) => {
        chrome.identity.getAuthToken({ interactive: true }, function(token) {
        if (chrome.runtime.lastError || !token) {
            reject(chrome.runtime.lastError);
        } else {
            resolve(token);
        }
        });
    });
}

async function async_deleteFile(fileId, continueCallback) {
    try {
      const token = await async_getAuthToken();
  
      const response = await fetch(`https://www.googleapis.com/drive/v2/files/${fileId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
  
      if (!response.ok) {
        throw new Error(`Error: ${response.statusText}`);
      }
  
      continueCallback();
  
    } catch (error) {
      console.error('Failed to delete file:', error);
    }
}
  
async function async_listGdriveBackups() {
    try {
        const token = await async_getAuthToken();

        const response = await fetch('https://www.googleapis.com/drive/v2/files?q=%27appdata%27+in+parents&maxResults=1000', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`
        }
        });

        if (!response.ok) {
            if(response.status == 401) {
                backgroundport.postMessage({request:"request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews"});
                console.warning('Failed to fetch files - authorization to access gdrive is not longer valid, need request it again', response);
            }
            if(response.status == 400) {
            }            
            console.error('Failed to fetch files:', response);
            throw new Error(`Error: ${response.statusText}`);
        }

        const data = await response.json();
        if(!data.items) console.error("ERROR obtainig list of backup files from Gdrive", response);
        renderGdriveBackupsList(data.items);

    } catch (error) {
        console.error('Failed to fetch files:', error);

    }
}







function isTabsOutlinerBackupFile(item) {
    return item['title'].indexOf(BACKUP_FILENAME) >= 0
}
function byTimesaved(o1,o2) {
    return o2['timesaved'] - o1['timesaved']
}

function renderGdriveBackupsList(items) {
    deleteChildNodes("gdriveBackupsListTable");
    deleteElementFromPage("backupNowBtn");

    var itemsListElement = getHtmlElementById("gdriveBackupsListTable");


    if(items) {
        items.forEach(function(dirEntry) {
            dirEntry['timesaved'] = (new Date(dirEntry['modifiedDate'])).getTime();
        });

        items = items.filter( isTabsOutlinerBackupFile )
                     .sort  ( byTimesaved );

        renderItems(items, itemsListElement);
    } else {
        itemsListElement.innerHTML = '<div class="backupsListEntry">Cannot Access Files List</div>';
    }

    insertAfter(getHtmlElementById("gdriveBackupsList"), createBackupNowBtn());
}


function renderItems(items, itemsListElement) {
    for (var i =0; i < items.length; i++) {
        var item = items[i];

        function getMachineLabel(item) {
            var machineLabel;
            try{machineLabel = JSON.parse(item['description'])['machineLabel']}catch(e){}
            return machineLabel ? "[" + machineLabel + "] " : "";
        }
        function getGdriveFileSizeLabel(item) {
           return item['fileSize'] ? " ("+Math.ceil(Number(item['fileSize'])/1024)+" KB)":"";
        }
        function getAutoManualLabel(item) {
            var isManual;
            try{
                return JSON.parse(item['description'])['manual'] ? " manually" : " automatically";
            } catch(e){}

            return "";
        }

        function makeBackupTitle(item) {
            var timesaved = new Date(item['timesaved']);
            var r = getMachineLabel(item) +
                    "Backup"+
                    getGdriveFileSizeLabel(item) +
                    getAutoManualLabel(item) +
                    " saved at " + timesaved.toLocaleTimeString() + ", " + timesaved.toLocaleDateString();
            return r;
        }

        var title = createElement('td', {
            innerText: makeBackupTitle(item)
        });

        var delBtn = createElement('button', {
            type:              "button",
            innerText:         "Delete",
            itemId:            item['id'],
            backupItemEntryId: item['id'],
            path:              item['downloadUrl'],
            isLocal:           !!item['isLocalFile'],
            onclick:           deleteBackup
        });

        var viewBtn = createElement('button', {
            type:        "button",
            innerText:   "View",
            itemId:      item['id'],
            path:        item['downloadUrl'],
            timesaved:   item['timesaved'],
            isLocal:     !!item['isLocalFile'],
            fileSize:    item['fileSize'],
            onclick:     viewBackup
        });

        var backupsListEntry = createElement('tr', { 'className': "backupsListEntry", 'id': item['id'] });

        backupsListEntry.appendChild(title);
        backupsListEntry.appendChild(createElement('td')).appendChild(delBtn);
        backupsListEntry.appendChild(createElement('td')).appendChild(viewBtn);

        itemsListElement.appendChild( backupsListEntry );
    }

    if(items.length == 0) {
        itemsListElement.innerHTML = '<div class="backupsListEntry">Backup Files Do Not Created Yet</div>';
    }
}

function fsErrorHandler(err){
    console.error('ERROR on file system access. FileError.code:', err['code']);
}


function listAllFiles(callback_listResults) {
    window.webkitRequestFileSystem(self.PERSISTENT, 1024*1024, onInitFs_listAllFiles, fsErrorHandler);

    function onInitFs_listAllFiles(fs) {

      var dirReader = fs.root.createReader();
      var entries = [];

      var readEntries = function() {
         dirReader.readEntries (function(results) {
          if (!results.length) {
              callback_listResults(entries);
          } else {
            entries = entries.concat( Array.prototype.slice.call(results || [], 0) );
            readEntries();
          }
        }, fsErrorHandler);
      };

      readEntries();

    }
}

function listLocalBackups() {
    listAllFiles(function(entries){
        var pattern = new RegExp("(.)-backup-([\\d]*)-[\\d]*\\.json");
        var nowTime = Date.now();
        var sortedBackupFilesWithTime = entries
            .filter(function(dirEntry) { return dirEntry.isFile && pattern.test(dirEntry.name)} )
            .map(function(dirEntry) { return {
                dirEntry,
                'timesaved'   : Number(dirEntry.name.match(pattern)[2]),
                'id'          : "id"+dirEntry.name.match(pattern)[2],
                'downloadUrl' : dirEntry.fullPath,
                'isLocalFile' : true,
                'description' : ""
            } } )
            .sort(function(o1,o2) { return Math.abs(o1['timesaved']-nowTime) - Math.abs(o2['timesaved']-nowTime) } );

        deleteChildNodes("localBackupsListTable");
        renderItems(sortedBackupFilesWithTime, getHtmlElementById("localBackupsListTable"));
    });

}

function saveSessionDataAsFile_fsErrorHandler(err){
    console.error('ERROR on file system access. FileError.code:', err['code']);
}

function saveSessionDataAsFile(filename, sessionData, onwriteend) {
    console.log('saveSessionDataAsFile START', filename, new Date().toTimeString());

    var exportDataString = JSON.stringify(sessionData);
    var exportDataBlob = new Blob([exportDataString]);
    webkitRequestFileSystem(PERSISTENT, exportDataBlob.size+100, fsReady, saveSessionDataAsFile_fsErrorHandler);

    function fsReady(fs){
        fs.root.getFile(filename, {create: true, exclusive: false}, function(fileEntry) {
            fileEntry.createWriter(function(fileWriter) {
                fileWriter.truncate(0);
                fileWriter.onwriteend = function() {
                    fileWriter.onwriteend = onwriteend || null;
                    fileWriter.write(exportDataBlob);
                }
              }, saveSessionDataAsFile_fsErrorHandler);
        }, saveSessionDataAsFile_fsErrorHandler);
    }
}

function performBackups(sessionDataAsOperations, localStorageFieldForLastBackupTimestamp, timeBetweenBackups, backupFilePrefix, howManyBackupsHandle) {
    var lastBackupTime = Number(localStorage[localStorageFieldForLastBackupTimestamp] || 0);
    if( Math.abs(Date.now() - lastBackupTime) > timeBetweenBackups ) {
        localStorage[localStorageFieldForLastBackupTimestamp] = Date.now();
        setTimeout(function() { 
            saveSessionDataAsFile(backupFilePrefix+Date.now()+"-"+sessionDataAsOperations.length+".json", sessionDataAsOperations, function onwriteend() {
            deleteOlderBackups(backupFilePrefix, howManyBackupsHandle);
        })}, 5000 + Math.round(Math.random()*2000) );
    }
}

function deleteOlderBackups(backupFilePrefix, howManyBackupsHandle) {
    listAllFiles(function(entries){
        var pattern = new RegExp(backupFilePrefix+"([\\d]*)-[\\d]*\\.json");
        var nowTime = Date.now();
        var sortedBackupFilesWithTime = entries.filter(function(dirEntry) { return dirEntry.isFile && pattern.test(dirEntry.name)} )
                                               .map(function(dirEntry) { return {dirEntry, 'time': Number(dirEntry.name.match(pattern)[1])} } )
                                               .sort(function(o1,o2) { return Math.abs(o1['time']-nowTime) - Math.abs(o2['time']-nowTime) } );

        for(var i = howManyBackupsHandle; i < sortedBackupFilesWithTime.length; i++) {
            deleteFileByFullPath(sortedBackupFilesWithTime[i]['dirEntry'].fullPath);
        }

        listLocalBackups();

    });
}

function deleteFileByFullPath(fullPath, continuneCallback) {
    continuneCallback = continuneCallback || function(){};
    webkitRequestFileSystem(PERSISTENT, 1024*1024 , function(fs) {
        fs.root.getFile(fullPath, {create: false}, function(fileEntry) {
            fileEntry.remove(continuneCallback);
        });
    });
}

function deleteLocalBackup(fullPath, continueCallback) {
    deleteFileByFullPath(fullPath, continueCallback);
}

function createBackupNowBtn() {
    var r = document.createElement('div');
    r.id = 'backupNowBtn';
    r.class = 'button';
    r.innerText = "Backup Now";

    r.onclick = backupNow;

    return r;
}

function viewBackup(event) {
    var item = this;

    var path        = item.path;
    var isLocal     = item.isLocal;
    var timestamp   = new Date(Number(item.timesaved));
    var itemId      = item.itemId;
    var fileSize    = Number(item.fileSize);


    viewTree(path, timestamp, fileSize, isLocal, false);
}

function viewTree(path, timestamp, fileSize, isLocal, isUserSelectedFile) {
    chrome.windows.create({
        url:'backup/backupview/view_tree.html?path='+encodeURIComponent(path)+'&timestamp='+timestamp.getTime()+'&fileSize='+fileSize+'&isLocal='+isLocal+'&isUserSelectedFile='+isUserSelectedFile,
        width:500
    }, null);
}

function deleteBackup(event) {
    var element = this;

    var t = Date.now();
    var isConfirmed = confirm("Are You Sure?");
    if((Date.now() - t) < 30) isConfirmed = true;

    if( isConfirmed ) {
        deleteElementFromPage(element.backupItemEntryId);
        if(element.isLocal)
            {deleteLocalBackup(  element.path,    listLocalBackups );}
        else
            {setAuthToken_deleteGdriveBackup( element.itemId, async_listGdriveBackups );}
    }
}

function backupNow() {
    backgroundport.postMessage({request:"request2bkg_performGdriveBackup", backupOperationId_:Math.random()});

    chrome.runtime.sendMessage({request:"message2bkg_getDataForLocalBackup"})
    .then( (sessionDataAsOperations) => {
            performBackups(sessionDataAsOperations, 'lastDaylyBackupTime', 0, "d-backup-", 20);
        }
    )

}


function msg2view_backupStarted_backgroundPageCall(response) {
    let isUploadStartedPhase = response.isUploadStartedPhase;
    if (isUploadStartedPhase)
        {switchBackupNowBtnToUploadingInProgressState();}
    else
        {switchBackupNowBtnToConnectingState();}
}
function msg2view_onAuthorizationTokenGranted_backgroundPageCall(response) {
    hide401Error();
}
function msg2view_onBackupSucceeded_backgroundPageCall(response) {
    setAuthToken_listGdriveFiles(false);
}
function msg2view_onGdriveAccessRewoked_backgroundPageCall(response) {
    show401Error_showAuthorizeGdriveAccessControls();
    switchBackupNowBtnToNormalState();
}
function msg2view_noConnectionError_backgroundPageCall(response) {
    let operationInitiatorId = response.operationInitiatorId;
    alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, "Network Error");
    switchBackupNowBtnToNormalState();
}
function msg2view_backupError_backgroundPageCall(response) {
    let operationInitiatorId = response.operationInitiatorId;
    let errorCode = response.errorCode;
    let errorMessage = response.errorMessage;
    alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, 'Error during Backup operation, try again later. Error message returned by server:' + errorMessage + '; Error code:' + errorCode);
    switchBackupNowBtnToNormalState();
}


var backupOperationId_;
function alertErrorMessageIfOurWindowIsOperationInitiator(operationInitiatorId, errorMessage) {
    if(operationInitiatorId == backupOperationId_) setTimeout(function(){alert(errorMessage)},1);
}

function switchBackupNowBtnToConnectingState() {
    var btn = document.getElementById('backupNowBtn');
    if(btn) {
        btn.innerHTML = "<img src='/img/loading_chrome.gif'/> Connecting...";
        btn.classList.add('uploadInProgress');
    }
}

function switchBackupNowBtnToUploadingInProgressState() {
    var btn = document.getElementById('backupNowBtn');
    if(btn) {
        btn.innerHTML = "<img src='/img/loading_chrome.gif'/> Uploading Backup...";
        btn.classList.add('uploadInProgress');
    }
}

function switchBackupNowBtnToNormalState() {
    var btn = getHtmlElementById('backupNowBtn');
    if(btn) {
        btn.innerText = "Backup Now";
        btn.classList.remove('uploadInProgress');
        btn.class = 'button';
    }
}

async function syncronizeInputFieldWithStorage(fieldId, defaultValue, storageLabel) {
    var inputElem = getHtmlElementById(fieldId);

    if(!inputElem) {
        console.error("syncronizeInputFieldWithStorage html field not present:", fieldId);
        return;
    }

    const result = await chrome.storage.local.get({ [storageLabel]: defaultValue });
    inputElem.value = result[storageLabel];

    inputElem.addEventListener('input', function(event) {
        var newValue = event.target.value.trim();
        
        if(newValue) {
            chrome.storage.local.set({ [storageLabel]: newValue });
        } else {
            chrome.storage.local.remove(storageLabel);
        }
    });
}

syncronizeInputFieldWithStorage("machineLabel", "", "machineLabel");




var authorizeButton = document.getElementById("authorizeButton");
var originalAuthorizeButtonText = authorizeButton.innerText;
authorizeButton.onclick = manualAuth_listGdriveFiles;

listLocalBackups();

