"use strict";

console.log('BACKGROUND.JS STARTED', new Date());



var debugLogChromeOperations = false;

var backEndInterface = new BackEndInterface();

var lastSeenTabs = [];

checkTabsChanges();

var winIdsForWhichNeedSkipScrollToView = new Map();

var mainActiveSessionViewWinId = null;
var mainActiveSessionViewTabId = null;
var activeSession;
var resolveActiveSessionReady;
var activeSessionReady = new Promise(function(resolve) { resolveActiveSessionReady = resolve; });

var notUnexpectedRemovedTabsIds = [];
var notUnexpectedRemovedWindowsIds = [];

chrome.action.onClicked.addListener(browserAction_onClicked);

if(chrome.runtime.id === 'eggkanocgddhmamlbiijnphhppkpkmkl') {
    chrome.action.setBadgeBackgroundColor({color:[0x32, 0x68, 0xcf, 255]}); 
} else {
    chrome.action.setBadgeBackgroundColor({color:[0x11, 0x78, 0x34, 255]}); 
}

chrome.tabs.onCreated.addListener(    updateBrowserActionTitle );
chrome.tabs.onRemoved.addListener(    updateBrowserActionTitle );
chrome.windows.onCreated.addListener( updateBrowserActionTitle );
chrome.windows.onRemoved.addListener( updateBrowserActionTitle );


    setTimeout( function() {
        console.log("=== TabsOutliner Background script code started ===");

        activeSession = new ActiveSession( 
            function continueExecution() {
                console.log("ActiveSession initialized");
                resolveActiveSessionReady();
                updateBrowserActionTitle();
                getOption('openOnStatup').then( (openOnStatup) => {
                    if(openOnStatup) openTabsOutlinerMainView();
                });
            });
    }, 300 );


var currentSessionSnapshotFilename = 'currentSessionSnapshot.json';

var userSelectedFileToOpen;

chrome.commands.onCommand.addListener(processCommand);

chrome.identity.onSignInChanged.addListener(function( accountInfo, isSignedIn) {
    checkAndUpdateLicenseStatusInAllViews( accountInfo, isSignedIn );
});

var licenseKeyLinkRegExp = /\?tabsoutlinerkey=(.*)/;
var alreadyDetektedLicenseKey;

chrome.tabs.onUpdated.addListener( licenseKeyLinkHandler );

setTimeout(function() {
    chrome.storage.sync.get({'licenseKeys': []}, adapter_proceedLicenseKeysFromSyncStorage);

    chrome.storage.onChanged.addListener(function(changes, namespace) {
        if(changes['licenseKeys']) {

            proceedLicenseKeysFromSyncStorage(changes['licenseKeys']['newValue']);
        }
    });
}, 1000);


var VIEW_selectTreeNodePlusScrollToNodeOnBrowserActionBtnClick = "__a";

var nextGlobalViewId = 1234;
var instanceId = Date.now();

var viewsCommunicationInterface = {
    viewPorts:[],

    viewRequestScrollNodeToViewInAutoscrolledViews:function(idMVC) {
        this.viewPorts.forEach( function (port) {
            try {
                port.postMessage({command: "msg2view_requestScrollNodeToViewInAutoscrolledViews", idMVC});
            } catch(exception) {
                console.error(exception);
            }
        })
    },

    portConnected:function(port) {
        this.viewPorts.push(port)
    },

    portDisconected:function(port) {
        const index = this.viewPorts.indexOf(port);
        if (index > -1) {
            this.viewPorts.splice(index, 1);
        } else {
            console.log("port.onDisconnect - warning - port was not found in ports list");
        }
    },

    postMessageToAllViews:function(message) {
        this.viewPorts.forEach( function (port) {
            try {
                port.postMessage(message);
            } catch(exception) {
                console.error(exception);
            }
        })
    },

    notifyObserversInViews:function(targedNodeIdMVC, parameters) {
        this.postMessageToAllViews({command:"msg2view_notifyObserver", idMVC:targedNodeIdMVC, parameters});
    },

    notifyObserversInViews_alsoUpdateCollapsedParents:function(targedNodeIdMVC, parameters, parentsUpdateData) {
        this.postMessageToAllViews({command:"msg2view_notifyObserver", idMVC:targedNodeIdMVC, parameters, parentsUpdateData});
    },

    notifyObserversInViews_onNodeUpdated:function(targedNodeIdMVC, modelDataCopy) {
        this.postMessageToAllViews({command:"msg2view_notifyObserver_onNodeUpdated", idMVC:targedNodeIdMVC, modelDataCopy});
    }



};

chrome.runtime.onConnect.addListener(function(port) {
    console.log("chrome.runtime.onConnect", port);
    viewsCommunicationInterface.portConnected(port);

    port.onMessage.addListener(function(msg) {
        console.log(msg.request, msg);

        activeSessionReady.then(function() { self[msg.request](msg,port); }); if(false) {
            request2bkg_getListOfAllActiveWindowNodes_continueToScrollUpToNextOpenWindow_onRequestedPort(msg,port);
            request2bkg_selectTreeNodePlusScrollToNodeOnBrowserActionBtnClick(msg,port);
            request2bkg_get_tree_structure(msg,port);
            request2bkg_setCursorToLastChildOfRoot(msg,port);
            request2bkg_activateNode(msg,port);
            request2bkg_activateHoveringMenuActionOnNode(msg, port);

            request2bkg_setCursorToNodeOrToFirstCollapsedParent(msg, port);

            request2bkg_onOkAfterSetNodeTabTextPrompt(msg, port);
            request2bkg_onOkAfterSetNodeNoteTextPrompt(msg, port);
            request2bkg_onOkAfterSetNodeWindowTextPrompt(msg, port);

            request2bkg_addNoteAsNextSiblingOfCurrentNode(msg, port);
            request2bkg_addNoteAsLastSubnodeOfCurrentNode(msg, port);
            request2bkg_addNoteAsParentOfCurrentNode(msg, port);
            request2bkg_addNoteAsFirstSubnodeOfCurrentNode(msg, port);
            request2bkg_addNoteAsPrevSiblingOfCurrentNode(msg, port);
            request2bkg_addNoteAtTheEndOfTree(msg, port);

            request2bkg_actionAddSeparatorBelove(msg, port);
            request2bkg_actionAddGroupAbove(msg, port);

            request2bkg_deleteHierarchy(msg, port);

            request2bkg_communicateDragStartDataToOtherViews(msg, port);

            request2bkg_moveHierarchy(msg, port);
            request2bkg_invertCollapsedState(msg, port);
            request2bkg_expandAll(msg, port);
            request2bkg_undoExpandAll(msg, port);

            request2bkg_performDrop(msg, port);

            request2bkg_moveCursor_toParent_butNotToRoot(msg, port);
            request2bkg_moveCursor_toFirstSubnode_expandIfCollapsed(msg, port);
            request2bkg_moveCursor_down(msg, port);
            request2bkg_moveCursor_up(msg, port);
            request2bkg_moveCursor_toLastSiblingInSameLevel(msg, port);
            request2bkg_moveCursor_toFirstSiblingInSameLevel(msg, port);

            request2bkg_actionFlattenTabsHierarchy(msg, port);
            request2bkg_actionMoveWindowToTheEndOfTree(msg, port);

            request2bkg_onViewWindowBeforeUnload_saveNow(msg, port);

            request2bkg_cloneTabsOutlinerView(msg, port);

            request2bkg_checkAndUpdateLicenseStatusInAllViews(msg, port);

            request2bkg_authTokenGranted_notifyAllOpenedViews(msg, port);
            request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews(msg, port);

            request2bkg_performGdriveBackup(msg, port);

            request2bkg_focusTab(msg, port);

            request2bkg_closeAllWindowsExceptThis(msg, port);

            request2bkg_optionsChanged_notifyAllViews(msg, port);

            request2bkg_storeUserSelectedFile(msg, port); 

        }

    });

    port.onDisconnect.addListener(function(port) {
        console.log("port.onDisconnect", port);
        viewsCommunicationInterface.portDisconected(port);
    });
});

const serviceWorkerId = Date.now() + Math.random();;


chrome.runtime.sendMessage({request:"message2bkg_twoAliveServiceWorkerPreventionWorkaround", serviceWorkerId})
.then( (response) => { console.error("GA_ MUST NEWER HAPPEN -  2 SERVICE WORKERS EXIST!!!", response) } )
.catch((error) => {  });


chrome.runtime.onMessage.addListener(
    function(msg, sender, sendResponse) {
      console.log("chrome.runtime.onMessage", msg, sender);
      if (msg.request === "message2bkg_ping") {
          if (typeof activeSession !== 'undefined' && activeSession && activeSession.treeModel) {
              sendResponse("pong");
          } else {
              sendResponse("loading");
          }
          return;
      }
      if (msg.request == "message2bkg_getCurrentSessionAsJsonString") {
            console.time("Serialize Tree");
            var exportData = serializeActiveSessionToOperations();
            console.timeEnd("Serialize Tree");
        
            console.time("Stringify Tree");
            var exportDataString = JSON.stringify(exportData);
            console.timeEnd("Stringify Tree");
        
            sendResponse(exportDataString);
      }
      if (msg.request == "message2bkg_setLicenseKey") {
            sendResponse(setLicenseKey(msg.key));
      }
      if (msg.request == "message2bkg_getDataForLocalBackup") {
            sendResponse(serializeActiveSessionToOperations());
      }
      if (msg.request == "message2bkg_twoAliveServiceWorkerPreventionWorkaround") {
            console.error("GA_ MUST NEWER HAPPEN - 2 SERVICE WORKERS EXIST!!! THIS HAPPENS DURING DEVELOPMENT WHEN SOURCES IS CHANGED FOR UNPACKED EXTENTION");
            
            console.log("msg.serviceWorkerId == serviceWorkerId", msg.serviceWorkerId == serviceWorkerId, msg.serviceWorkerId, serviceWorkerId);

            if(msg.serviceWorkerId != serviceWorkerId)
                {chrome.runtime.reload();}
        
            sendResponse(msg.serviceWorkerId == serviceWorkerId); 
      }      
    }
);

function request2bkg_storeUserSelectedFile(msg, port) {
    storeUserSelectedFile(msg.file);
}

function request2bkg_optionsChanged_notifyAllViews(msg, port) {
    optionsChanged_notifyAllViews(msg.changedOption);
}

function request2bkg_closeAllWindowsExceptThis(msg, port) {
    closeAllWindowsExceptThis(msg.preserveWinId);
}

function request2bkg_focusTab(msg, port) {
    focusTab(msg.tabWindowId, msg.tabId); 
}

function request2bkg_performGdriveBackup(msg, port) {
    performGdriveBackup(msg.backupOperationId_);
}

function request2bkg_authTokenGranted_notifyAllOpenedViews(msg, port) {
    callOnAuthorizationTokenGranted_ForAllViews();
}

function request2bkg_authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews(msg, port) {
    authTokenInvalidOrAbsent_dropAndNotifyAllOpenedViews();
}

function request2bkg_checkAndUpdateLicenseStatusInAllViews(msg, port) {
    checkAndUpdateLicenseStatusInAllViews();
}


function request2bkg_onViewWindowBeforeUnload_saveNow(msg, port) {
    activeSession.treeModel.saveNowOnViewClose();
}

function request2bkg_cloneTabsOutlinerView(msg, port) {
    cloneTabsOutlinerView(msg.tabsOutlinerInitiatorWindow_outerWidth, msg.tabsOutlinerInitiatorWindow_screenX, msg.sourceViewPageYOffset);
}

function request2bkg_performDrop(msg, port) {

    msg.dataTransferContainer.items = Object.keys(msg.dataTransferContainer).map((key) => { return { type: key }; });
    msg.dataTransferContainer.getData = function(type) { return this[type]; };

    var nodesHierarchy = prepareDragedModel(msg.dataTransferContainer, msg.instanceUnicalClipboardDataMimeType, activeSession.treeModel);
    if(nodesHierarchy) activeSession.treeModel.moveCopyHierarchy( msg.dropTarget, nodesHierarchy, msg.dropAsCopy, port );
}

function request2bkg_actionMoveWindowToTheEndOfTree(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    var tabsOrganizer = nodeModel.findFirstSavedOrOpenTabsOrganizerInPathToRoot();
    if(tabsOrganizer) tabsOrganizer.moveToTheEndOfTree();
}

function request2bkg_actionFlattenTabsHierarchy(msg, port) {


    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    var a = [nodeModel];

    if(nodeModel.colapsed) nodeModel.findAllTabsOrganizersInsideHierarchy(a);

    a.forEach((node) => node.flattenTabsHierarchy_skipTabsOrganizers() )
}

function request2bkg_moveCursor_toFirstSiblingInSameLevel(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    if(!nodeModel.parent) return;
    if(nodeModel.parent.subnodes.length == 0) return;

    requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, nodeModel.parent.subnodes[0], false);
}

function request2bkg_moveCursor_toLastSiblingInSameLevel(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    if(!nodeModel.parent) return;
    if(nodeModel.parent.subnodes.length == 0) return;

    requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, nodeModel.parent.subnodes[nodeModel.parent.subnodes.length-1], false);
}

function request2bkg_moveCursor_up(msg, port) {
    request2bkg_moveCursor_fn(msg, port, node => node.findNodeOnPrevRow() )

}

function request2bkg_moveCursor_down(msg, port) {
    request2bkg_moveCursor_fn(msg, port, node => node.findNodeOnNextRow(false) )
}

function request2bkg_moveCursor_fn(msg, port, fn) {
    let cursoredNode = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!cursoredNode) return;

    let repeat = +msg.repeat;

    while(repeat-- && cursoredNode) {
        cursoredNode = fn(cursoredNode);
        if(cursoredNode)
            {requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, cursoredNode, false);}
    }
}

function request2bkg_moveCursor_toFirstSubnode_expandIfCollapsed(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCollapsing(false);
    if(nodeModel.subnodes.length > 0)
        {requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, nodeModel.subnodes[0], false);}

}

function request2bkg_moveCursor_toParent_butNotToRoot(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    if(!nodeModel.parent) return;
    if(!nodeModel.parent.parent) return;

    requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, nodeModel.parent, false);
}



function request2bkg_invertCollapsedState(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCollapsing(!nodeModel.colapsed);
}

function request2bkg_expandAll(msg, port) {
    if(!activeSession || !activeSession.treeModel) return;
    activeSession.undoExpandAllNodesList = activeSession.treeModel.getAllCollapsedNodes();
    activeSession.undoExpandAllNodesList.forEach(function(node) {
        node.setCollapsing(false);
    });
}

function request2bkg_undoExpandAll(msg, port) {
    if(!activeSession || !activeSession.undoExpandAllNodesList) return;
    activeSession.undoExpandAllNodesList.forEach(function(node) {
        node.setCollapsing(true);
    });
    activeSession.undoExpandAllNodesList = null;
}

function request2bkg_moveHierarchy(msg, port) {
    activeSession.treeModel.moveHierarchy_byIdMVC(msg.dropTarget, msg.hierarchyToMoveIdMVC);
}

function request2bkg_communicateDragStartDataToOtherViews(msg, port) {
    viewsCommunicationInterface.postMessageToAllViews({command:"msg2view_onDragStartedInSomeView", currentlyDragedIdMVC: msg.currentlyDragedIdMVC});
}

function request2bkg_deleteHierarchy(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCollapsing(true);
    DeleteAction_performAction(nodeModel, port);
}

function request2bkg_addNoteAsLastSubnodeOfCurrentNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCollapsing(false);
    let newnote = nodeModel.insertAsLastSubnode(activeSession.treeModel.createNodeNote());
    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);
}

function request2bkg_addNoteAsNextSiblingOfCurrentNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    let newnote = nodeModel.insertAsNextSibling(activeSession.treeModel.createNodeNote());
    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);
}

function request2bkg_addNoteAsParentOfCurrentNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    let newnote = nodeModel.insertParent(activeSession.treeModel.createNodeNote());
    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);

}

function request2bkg_addNoteAsFirstSubnodeOfCurrentNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCollapsing(false);

    let newnote = nodeModel.insertAsFirstSubnode(activeSession.treeModel.createNodeNote());
    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);
}

function request2bkg_addNoteAsPrevSiblingOfCurrentNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    let newnote = nodeModel.insertAsPreviousSibling(activeSession.treeModel.createNodeNote());

    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);
}

function request2bkg_addNoteAtTheEndOfTree(msg, port) {

    let nodeModel = activeSession.treeModel.currentSession_rootNode; if(!nodeModel) return;

    let newnote = nodeModel.insertAsLastSubnode(activeSession.treeModel.createNodeNote());

    msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote);
}

function request2bkg_actionAddSeparatorBelove(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.insertAsNextSibling(activeSession.treeModel.createNodeSeparator());
}

function request2bkg_actionAddGroupAbove(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.insertAsPreviousSibling(activeSession.treeModel.createNodeGroup());
}

function msg2view_setCursor_activateNodeNoteEditTextPrompt(port, newnote) {
    port.postMessage({ command: "msg2view_setCursorHere", targetNodeIdMVC: newnote.idMVC, doNotScrollView:false});

    newnote.editTitle(port);
}

function request2bkg_onOkAfterSetNodeWindowTextPrompt(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCustomTitle(msg.newText);
}

function request2bkg_onOkAfterSetNodeTabTextPrompt(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.setCustomTitle(msg.newText);
}

function request2bkg_onOkAfterSetNodeNoteTextPrompt(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if (!nodeModel) return;

    var newText = msg.newText;

    if      (newText.toLowerCase().indexOf('2g ') == 0) nodeModel.replaceSelfInTreeBy_mergeSubnodesAndMarks(makeGroup(newText));
    else if (newText.indexOf('----') == 0) nodeModel.replaceSelfInTreeBy_mergeSubnodesAndMarks(new NodeSeparatorLine({'separatorIndx': 0}));
    else if (newText.indexOf('====') == 0) nodeModel.replaceSelfInTreeBy_mergeSubnodesAndMarks(new NodeSeparatorLine({'separatorIndx': 1}));
    else if (newText.indexOf('....') == 0) nodeModel.replaceSelfInTreeBy_mergeSubnodesAndMarks(new NodeSeparatorLine({'separatorIndx': 2}));
    else nodeModel.setNodeTitle(newText)


    function makeGroup(titleStrWith2g) {
        var r = new NodeGroup();
        r.setCustomTitle(titleStrWith2g.substr('2g '.length));
        return r;
    }
}

function performAction(nodeModel, actionId, port){
    var action = nodeModel.getHoveringMenuActions()[actionId];

    if(action) action.performAction(nodeModel, port);
}

function request2bkg_activateHoveringMenuActionOnNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    performAction(nodeModel, msg.actionId, port)
}

function request2bkg_activateNode(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    nodeModel.onNodeDblClicked(activeSession.treeModel, port, msg.isAlternativeRestore);
}

function request2bkg_setCursorToNodeOrToFirstCollapsedParent(msg, port) {
    var nodeModel = activeSession.treeModel.findNodeByIdMVC(msg.targetNodeIdMVC);
    if(!nodeModel) return;

    requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, nodeModel, false );
}

function requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, targetNode, doNotScrollView) {
    requestCaller_setCursorToNode(port, targetNode.getFirstCollapsedNodeInPathFromRootOrThisIfNotHiden().idMVC, doNotScrollView);
}

function requestCaller_setCursorToNode(port, targetNodeIdMVC, doNotScrollView) {
    port.postMessage({ command: "msg2view_setCursorHere", targetNodeIdMVC, doNotScrollView});
}

function request2bkg_getListOfAllActiveWindowNodes_continueToScrollUpToNextOpenWindow_onRequestedPort(msg, port) {
    var allOpenWindows = activeSession.treeModel.getListOfAllActiveWindowNodes();
    var allOpenWindowsIdMVCs = [];
    allOpenWindows.forEach(function(node){
        allOpenWindowsIdMVCs.push(node.idMVC);
    });

    port.postMessage({command:"msg2view_continueToScrollUpToNextOpenWindow", allOpenWindowsIdMVCs});
}


function request2bkg_selectTreeNodePlusScrollToNodeOnBrowserActionBtnClick(msg, port) {
    var scrollToVieWinId          = msg.scrollToVieWinId;
    var focusTabId                = msg.focusTabId;


    var windowNode = activeSession.treeModel.findActiveWindow(scrollToVieWinId);
    if(windowNode) windowNode.requestScrollNodeToViewInAutoscrolledViews(viewsCommunicationInterface);

    var tabNode = activeSession.treeModel.findActiveTab(focusTabId);
    if(tabNode)         requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, tabNode,    false);
    else if(windowNode) requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, windowNode, false);
}


function request2bkg_get_tree_structure(msg, port) {
    console.time("request2bkg_get_tree_structure data wraping");
    let data = new NodeModelMVCDataTransferObject(activeSession.treeModel[0]);
    console.timeEnd("request2bkg_get_tree_structure data wraping");

    console.time("port.postMessage({command:\"msg2view_initTreeView\"");
    port.postMessage({command:"msg2view_initTreeView",
        rootNode_currentSession: data,
        globalViewId:            nextGlobalViewId++,
        instanceId
    });
    console.timeEnd("port.postMessage({command:\"msg2view_initTreeView\"");
}

function request2bkg_setCursorToLastChildOfRoot(msg, port) {
    var rootNode = activeSession.treeModel.currentSession_rootNode;
    var lastRootChild = rootNode.subnodes[rootNode.subnodes.length-1];
    requestCaller_setCursorToNodeOrToFirstCollapsedParent(port, lastRootChild, false);
}

(() => {
    const INTERNAL_BACKUP_PORT = "CT_Internal_backup_port";
    var backup_port = null;

    const SECONDS = 1000;
    var lastCall = Date.now();
    var isFirstStart = true;
    var timer = 4*SECONDS;
    var wakeup = setInterval(BackupUnstuck, timer);
        
    async function BackupUnstuck() {

        const now = Date.now();
        const age = now - lastCall;

        function convertNoDate(long) {
            var dt = new Date(long).toISOString()
            return dt.slice(-13, -5)
        }
        
        if(backup_port == null) {
            backup_port = chrome.runtime.connect({name:INTERNAL_BACKUP_PORT})

            backup_port.onDisconnect.addListener( (p) => {
                if (chrome.runtime.lastError){
                } else {
                    console.error(`(DEBUG BackupUnstuck): port disconnected - MUST NEVER HAPPEN !!!`);
                }

                backup_port = null;
            });
        }

        if(backup_port) {
            backup_port.postMessage({content: "initiate_backup"});
            
            if (chrome.runtime.lastError) {                              
                console.error(`(DEBUG BackupUnstuck): postMessage error: ${chrome.runtime.lastError.message}`);                
            } else {                               
            }            
        }         
        if (isFirstStart) {
            isFirstStart = false;
            clearInterval(wakeup);
            timer = 260*SECONDS;
            wakeup = setInterval(BackupUnstuck, timer);
        }        
    }
})();


function getTabs(windowId) {
    return new Promise((resolve, reject) => {
        chrome.tabs.query({ windowId }, (tabsList) => {
            if (chrome.runtime.lastError) {
                return reject(chrome.runtime.lastError);
            }
            resolve(tabsList);
        });
    });
}

function tabsListContainOurViews(tabsList) {
    const extensionTabs = tabsList.filter(tab => tab.url && tab.url.includes(chrome.runtime.getURL('')));

    return extensionTabs.length > 0;
}        




function getJsonFromQueryString(url) {
  var questionMarkStart = url.indexOf('?');
  var anchorStart = url.lastIndexOf('#');
  var query = url.substring(questionMarkStart+1, anchorStart < 0 ? url.length : anchorStart);
  var data = query.split("&");
  var result = {};
  for(var i=0; i<data.length; i++) {
    var item = data[i].split("=");
    result[item[0]] = item[1];
  }
  return result;
}

function console_log_differenceTransaction(diff) {
    console.group("Diff Data");
    if(diff['k']) for(var key in diff['k']) console.log('%s:%c %s', key, 'color:#522900', diff['k'][key]);
    else          console.log('NO KNOTS');

    if(diff['c']) for(    key in diff['c']) console.log('%s:%c %s', key, 'color:#00297A', diff['c'][key]);
    else          console.log('NO ENTRIES');
    for(key in diff)
        {if(key != 'k' && key != 'c')console.log('%s:%c', key, 'color:orange', diff[key]);}
    console.groupEnd();
}

function getLocalStorageConfigInfoAsJsonString() {
    var r = {};

    for( var key in localStorage ) {
        if( Object.prototype.hasOwnProperty.call(localStorage, key) && localStorage[key].length < 500 )
            {r[key] = localStorage[key]}
    }

    return JSON.stringify(r);
}


function BackEndInterface(){
    this.authorizedServerSides =[ "http://localhost:8080",
                                  "https://tamnubatest.appspot.com",
                                  "https://gcdc2013-tabsoutliner.appspot.com",
                                  "https://tabs-outliner.appspot.com",
                                  "https://pro.tabsoutliner.com"];

    this.profilePath           = "/profile";
    this.usedTokens            = {};
}

BackEndInterface.prototype.ifThisIsOurServerSideProfilePathReturnParams = function(url) {
    for(var i = 0; i < this.authorizedServerSides.length; i++) {
        var testStr = this.authorizedServerSides[i] + this.profilePath;
        if(url.indexOf(testStr) === 0) {
            var r = getJsonFromQueryString(url.substr(testStr.length));
            r.serverSideUri = this.authorizedServerSides[i];
            return r;
        }
    }

    return null;
};

BackEndInterface.prototype.titleContainConfirmIndicator = function(title) {
    var confirmMark = '[#]';
    return (title.length - title.lastIndexOf(confirmMark)) === confirmMark.length;
};

BackEndInterface.prototype.callOnBackEndInterface = function(params_serverSideUri, actionToCall) {
    var backEndInterfaceGlobalObjectCreatedByGatewayScript = '__backEndInterface';
    if(!window[backEndInterfaceGlobalObjectCreatedByGatewayScript]) {
        if(debugLogChromeOperations) console.log("BE-IS-NOT-READY-WILL-LOAD");
        var backEndInterfaceScript = document.createElement('script');
        backEndInterfaceScript.type = 'text/javascript';
        backEndInterfaceScript.async = true;
        backEndInterfaceScript.src = params_serverSideUri+'/static/to_backend_gateway_4.js';
        var s = document.getElementsByTagName('script')[0];
        s.parentNode.insertBefore(backEndInterfaceScript, s);

        backEndInterfaceScript.onload = function() {
            actionToCall(window[backEndInterfaceGlobalObjectCreatedByGatewayScript]);
        };
        backEndInterfaceScript.onerror = function() {
            console.error("BEINT LOAD ERROR");
        };
    } else {
        if(debugLogChromeOperations) console.log("BE-ALREADY-LOADED-AND-READY");
        actionToCall(window[backEndInterfaceGlobalObjectCreatedByGatewayScript]);
    }
};

function getNewChromeSessionAndUpdateChangedTabs() {
    chrome.tabs.query({}, function(chromeActiveTabObjectsList) {
        for(i = 0; i < chromeActiveTabObjectsList.length; i++) {
            var isChanged = false;

            var currentChromeTabObj  = chromeActiveTabObjectsList[i];
            var lastSeenChromeTabObj = lastSeenTabs[currentChromeTabObj.id];

            if(lastSeenChromeTabObj && lastSeenChromeTabObj.title !== currentChromeTabObj.title) {
                if(debugLogChromeOperations) console.log("TABSCHECKER New Tab Title:", lastSeenChromeTabObj.title,"-->",currentChromeTabObj.title);
                isChanged = true;
            }

            if(lastSeenChromeTabObj && lastSeenChromeTabObj.url !== currentChromeTabObj.url) {
                if(debugLogChromeOperations) console.log("TABSCHECKER New Tab Url:", lastSeenChromeTabObj.url,"-->",currentChromeTabObj.url);
                isChanged = true;
            }

            if(lastSeenChromeTabObj && currentChromeTabObj.favIconUrl && lastSeenChromeTabObj.favIconUrl !== currentChromeTabObj.favIconUrl) {
                if(debugLogChromeOperations) console.log("TABSCHECKER New Tab favIconUrl:", lastSeenChromeTabObj.favIconUrl,"-->",currentChromeTabObj.favIconUrl);
                isChanged = true;
            }

            if(lastSeenChromeTabObj && lastSeenChromeTabObj.status !== currentChromeTabObj.status) {
                if(debugLogChromeOperations) console.log("TABSCHECKER New Tab status:", lastSeenChromeTabObj.status,"-->",currentChromeTabObj.status);
                isChanged = true;
            }

            if(isChanged) {
                if(debugLogChromeOperations) console.log("TABSCHECKER DETECT TAB UPDATE", currentChromeTabObj);
                if(activeSession && activeSession.treeModel) {
                    var tabModel = activeSession.treeModel.findActiveTab(currentChromeTabObj.id);
                    if(tabModel) tabModel.updateChromeTabObj( currentChromeTabObj );
                }
            }
        }

        lastSeenTabs = [];
        for(var i = 0; i < chromeActiveTabObjectsList.length; i++)
            {lastSeenTabs[chromeActiveTabObjectsList[i].id] = chromeActiveTabObjectsList[i];}
    });
}

function checkTabsChanges() {
    var CHECK_INTERVAL = 2000;
    if(debugLogChromeOperations) console.log("@@@@@ TABS CHECK STARTED, interval:", CHECK_INTERVAL);
    function tabsCheck() {
        getNewChromeSessionAndUpdateChangedTabs();
        setTimeout(tabsCheck, CHECK_INTERVAL);
    }
    tabsCheck();
}


function threadCheck() {
    var CHECK_INTERVAL = 30;
    console.log("@@@@@ THREAD CHECK STARTED, interval:", CHECK_INTERVAL);

    var startTime = Date.now();
    var lastCheckTime = startTime;
    var checks = [];
    function threadCheckCheck() {
        var time = Date.now();
        checks.push( ( (time - lastCheckTime) <= (CHECK_INTERVAL + 7) ) ? '.' : (time - lastCheckTime) );
        if((time - startTime) < 10000) {
            setTimeout(threadCheckCheck, CHECK_INTERVAL);
        } else {
            var msg = "";
            for(var i = 0; i < checks.length; i++) msg += checks[i] + ' ';
            console.log("@@@@@ THREAD CHECKS:\n", msg);
        }
        lastCheckTime = time;
    }

    threadCheckCheck();
}

function serializeActiveSessionToJSO() {
    return activeSession.treeModel.serializeHierarchyAsJSO();
}

function serializeActiveSessionToOperations() {
    return activeSession.treeModel.serializeAsOperationsLog();
}

function saveCurrentSessionAsJSONtoLocalStorage() {
    console.log('saveCurrentSessionAsJSON to LocalStorage ====================================');
    var startTime = Date.now();
    var dataToSave_Objects_startTime = Date.now();
    var dataToSave_Objects = serializeActiveSessionToJSO();
    var dataToSave_Objects_stopTime = Date.now();


    var dataToSave_Strings_startTime =  Date.now();
    var dataToSave_Strings = JSON.stringify(dataToSave_Objects);
    var dataToSave_Strings_stopTime =  Date.now();


    var startToStorageTime =  Date.now();
    localStorage.setItem(currentSessionSnapshotDbKey, dataToSave_Strings);
    localStorage.setItem('timestamp', Date.now());
    var stopToStorageTime =  Date.now();

    console.log('SerializeToObjectsTime', dataToSave_Objects_stopTime - dataToSave_Objects_startTime);
    console.log('ObjectsToStringTime', dataToSave_Strings_stopTime - dataToSave_Strings_startTime);


    console.log('SaveTime', stopToStorageTime - startToStorageTime);
    console.log('FullSaveTime', stopToStorageTime - startTime);
    console.log('');

}

function saveCurrentSessionAsOperationsToIndexedDbNow() {
    var startTime = Date.now();

    var dataToSave_Objects = serializeActiveSessionToOperations();

    var startToStorageTime =  Date.now();

    saveToDefaultIndexedDB(currentSessionSnapshotDbKey, dataToSave_Objects);

    var stopToStorageTime =  Date.now();




}




var INDEXED_DB_TRANSACTION_readonly  = "readonly";
var INDEXED_DB_TRANSACTION_readwrite = "readwrite";


var dataBaseSchemeV33 = { dbName:"TabsOutlinerDB2"
                        , dbVersion:2
                        , dbObjectStoreName:"current_session_snapshot" };

var dataBaseSchemeV34_Default = { dbName:"TabsOutlinerDB34"
                                , dbVersion:2
                                , dbObjectStoreName:"current_session_snapshot" };

var currentSessionSnapshotDbKey    = 'currentSessionSnapshot';

function openIndexedDbToUse_neverCreateAnything(dataBaseScheme, useDbCallback) {
    throw new Error();


    var openRequest = indexedDB.open(dataBaseScheme.dbName, dataBaseScheme.dbVersion);

    openRequest.onblocked = function (event) {
        if(console) console.error("ERROR IndexedDB openRequest.onblocked", event);
        useDbCallback(null);
    };

    openRequest.onerror = function (event) {
        if(console) console.error("ERROR IndexedDB openRequest.onerror",  event.target.webkitErrorMessage, event.target.errorCode, event);
        useDbCallback(null);
    };


    openRequest.onsuccess = function(event) {

        var db = this.result;
        useDbCallback(db);

    };
}

function openIndexedDbToUse_createStoreIfAbsent(dataBaseScheme, useDbCallback) {

    var startTime_openIndexedDbToUse = Date.now();

    var openRequest = indexedDB.open(dataBaseScheme.dbName, dataBaseScheme.dbVersion);

    openRequest.onblocked = function (event) {
        if(console) console.error("ERROR IndexedDB openRequest.onblocked:", event);
        useDbCallback(null);
    };

    openRequest.onerror = function (event) {
        if(console) {
            console.error("ERROR IndexedDB openRequest.onerror:",  event['target']['webkitErrorMessage'], event['target']['errorCode'], event,
            "\nSERIOUS ERROR IndexedDB folder is corrupted most likely - need manualy delete the extension IndexedDB folder to recover from this!\n"+
            "the folder is contained in Chrome profile (use chrome:version to learn the correct path) and has the name: \nIndexedDB/chrome-extension_eggkanocgddhmamlbiijnphhppkpkmkl_0.indexeddb.leveldb\n"+
            "This was very common error in Chrome v24 and Chrome v25 because of some LevelDB engine bug which was introduced in Chrome v24; \nChrome v26 delete such corrupted database folders on open automaticaly");
        }
        useDbCallback(null);
    };

    openRequest.onupgradeneeded = function (event) {
        if(console) console.log("IndexedDB openRequest.onupgradeneeded",  event);
        var db = event.target.result;
        createObjectStoreAndIndexIfNoObjectStores(db, dataBaseScheme, event.oldVersion);
    };

    openRequest.onsuccess = function(event) {

        var db = this.result;

        var oldVersion = Number(db.version);
        if (oldVersion !== dataBaseScheme.dbVersion) {

            if(console) console.log("IndexedDB openRequest.onsuccess - oldVersion !== dbVersion - will do db.setVersion",  event);

            if (!db.setVersion) { throw new Error(); }

            var versionRequest = db.setVersion(dataBaseScheme.dbVersion);
            versionRequest.onsuccess = function (event) {
                if(console) console.log("IndexedDB versionRequest.onsuccess",  event);
                createObjectStoreAndIndexIfNoObjectStores(db, dataBaseScheme, oldVersion);

                var transaction = event.target.result;
                transaction.oncomplete = function() {
                    useDbCallback(db);
                };
            };
        } else {
            useDbCallback(db);
        }
    };
}

function createObjectStoreAndIndexIfNoObjectStores(db, dataBaseScheme, oldVersion) {
    if(console) console.log("IndexedDB = Create ObjectStore in DB ===================");

    if(db['objectStoreNames'].length === 0) {
        var objectStore = db.createObjectStore(dataBaseScheme.dbObjectStoreName, { 'keyPath': "key" });
        objectStore.createIndex("key", "key", { 'unique': true })
    }
}



function saveDataToDB(db, objectStoreName, key, JSO, onDone) {

    var transaction = db.transaction([objectStoreName], INDEXED_DB_TRANSACTION_readwrite);

    var objectStore = transaction.objectStore(objectStoreName);

    var startRIB_add = Date.now();
    var data = {key, 'data':JSO};
    var putRequest = objectStore.put(data);
    var stopRIB_add = Date.now();

    putRequest.onsuccess = function(event) {

    };

    putRequest.onerror = function(event) {
        if(console) console.log("IndexedDB ERROR putRequest.onerror", event);
    };

    transaction.oncomplete = function(event) {



        if(onDone) onDone(db);
    };

    transaction.onerror = function(event) {
        if(console) console.log("IndexedDB ERROR write transaction.onerror", event);
    };
}

function readDataFromDB(db, objectStoreName, key, callback) {

    var transaction = db.transaction([objectStoreName], INDEXED_DB_TRANSACTION_readonly);

    var getRequest = transaction.objectStore(objectStoreName).get(key);

    getRequest.onsuccess = function(event) {

        if( event.target.result === undefined )
            {callback(undefined);}
        else
            {callback(event.target.result.data );}

    };

    getRequest.onerror = function(event) {
        if(console) console.log("IndexedDB ERROR getRequest.onerror", event);
        callback(undefined);
    };

    transaction.oncomplete = function(event) {
    };

    transaction.onerror = function(event) {
        if(console) console.log("IndexedDB ERROR read transaction.onerror", event);
        callback(undefined);
    };
}

function saveToDefaultIndexedDB(key, data) {
    if(debugLogChromeOperations) if(console) console.log('saveToDefaultIndexedDB START', new Date().toTimeString());

    openIndexedDbToUse_createStoreIfAbsent( dataBaseSchemeV34_Default, function(db){
        if(db) {
            saveDataToDB(db, dataBaseSchemeV34_Default.dbObjectStoreName, key, data, function() {
            });
        } else {
            window['treeWriteFail'] = true;
        }
    })
}

function readOperationsFromIndexedDB( dataBaseScheme, callback ) {
    var multipleCallbackinvocationOnErrorsChecker_db = 0;
    if(++multipleCallbackinvocationOnErrorsChecker_db !== 1) return;

    openIndexedDbToUse_createStoreIfAbsent( dataBaseScheme, function(db){
        try {
            if(!db) throw new Error("IDB open error");
            readDataFromDB(db, dataBaseScheme.dbObjectStoreName, currentSessionSnapshotDbKey, function(data) {
                if(console) console.log("IDB READ-DONE", dataBaseScheme.dbName);
                try{
                    callback(data);
                } catch(e) {
                    console.error("ERROR !!! IDB READ CALLBACK EXECUTION EXCEPTION - ERROR DURING TREE INSTANTIATION FROM SERIALIZED DATA", e);
                    console.log(e['message']);
                    console.log(e['stack']);
                }
            })
        } catch(e) {
            console.error("ERROR !!! IDB READ ERROR", dataBaseScheme.dbName, e);
            console.log(e['message']);
            console.log(e['stack']);
            callback(null);
        }
    })
}

var OnRemovedTracker = Class.extend({
    init:function() {
        this.PERIOD_OF_INACTIVITY_BEFORE_CLEARING_DATA = 25*1000;
        this.lastSessionOnRemoved = this._getDataFromLocalStorage();
        this.clearStorage();
    },

    clearStorage:function() {
        this.recentlyRemoved = this.getEmptyOnRemovedCollection();
        this._dumpDataToLocalStorage();
        this.clearTimerID  = null;
    },

    getEmptyOnRemovedCollection:function() {
        return {'removedTabs':{}, 'removedWindows':{}};
    },

    _dumpDataToLocalStorage:function() {
        try{
        var s = JSON.stringify(this.recentlyRemoved);
        if(s.length < 100000)
            {localStorage['recentlyRemoved'] = s;}
        } catch(e) {console.error("ERROR DDTLS",e);}
    },

    _getDataFromLocalStorage:function(){
        try{
        var removedItems = JSON.parse(localStorage['recentlyRemoved']);
        }catch(e){}
        if(!removedItems || !removedItems['removedWindows'] || !removedItems['removedTabs'] )
            {removedItems = this.getEmptyOnRemovedCollection();}

        return removedItems;
    },

    recentlyRemovedItemsListUpdated_dubpData_scheduleClear:function() {
        this._dumpDataToLocalStorage();

        clearTimeout(this.clearTimerID);
        this.clearTimerID = setTimeout(this.clearStorage.bind(this), this.PERIOD_OF_INACTIVITY_BEFORE_CLEARING_DATA);
    },

    register_onTabRemoved:function(tabId, isWindowClosingInfo) {
        this.recentlyRemoved['removedTabs'][tabId] = isWindowClosingInfo;
        if(isWindowClosingInfo && isWindowClosingInfo.isWindowClosing)
            {this.recentlyRemoved['removedWindows'][isWindowClosingInfo.windowId] = Date.now();}

        this.recentlyRemovedItemsListUpdated_dubpData_scheduleClear();
    },

    register_onWindowRemoved:function(windowId) {
        this.recentlyRemoved['removedWindows'][windowId] = Date.now();

        this.recentlyRemovedItemsListUpdated_dubpData_scheduleClear();
    },

    getTabsOnRemovedEventsFromLastSession:function() {
        return this.lastSessionOnRemoved['removedTabs'];
    },

    getWindowsOnRemovedEventsFromLastSession:function() {
        return this.lastSessionOnRemoved['removedWindows'];
    },

    EOC:null
});
function SaveScheduler(saveFunction, UPDATES_ACCUMULATING_PERIOD, MAXIMUM_POSTPONE_BECAUSE_OF_UPDATES_PERIOD_BEFORE_FORCED_SAVE){
    this.performSaveFunction = saveFunction;
    this.timeOfFirstUnsavedUpdate = null;
    this.timeoutCallId = 0;
    this.MAXIMUM_POSTPONE_BECAUSE_OF_UPDATES_PERIOD_BEFORE_FORCED_SAVE = MAXIMUM_POSTPONE_BECAUSE_OF_UPDATES_PERIOD_BEFORE_FORCED_SAVE;
    this.UPDATES_ACCUMULATING_PERIOD                                   = UPDATES_ACCUMULATING_PERIOD;
}

SaveScheduler.prototype = {
    _cancellAnyAlreadyScheduledSaveCall : function()    {
        clearTimeout(this.timeoutCallId)
    },

    _callSave : function() {
        if(debugLogChromeOperations) { console.log("SaveScheduler(%d)::_callSave():", this.UPDATES_ACCUMULATING_PERIOD); }

        this.timeOfFirstUnsavedUpdate = null;
        (this.performSaveFunction)();
    },

    _scheduleSaveCall: function(period) {
        this.timeoutCallId = setTimeout(this._callSave.bind(this), period)
    },

    _isWeAllreadyPostponeSaveExecutionForTooMuch: function() {
        return (Date.now() - this.timeOfFirstUnsavedUpdate) > this.MAXIMUM_POSTPONE_BECAUSE_OF_UPDATES_PERIOD_BEFORE_FORCED_SAVE;
    },

    processUpdateRequest: function() {
        if(!this.timeOfFirstUnsavedUpdate) this.timeOfFirstUnsavedUpdate = Date.now();

        var scheduleToCallInNmilisecond = this._isWeAllreadyPostponeSaveExecutionForTooMuch() ? 1 : this.UPDATES_ACCUMULATING_PERIOD;

        if(debugLogChromeOperations) { console.log("SaveScheduler(%d)::processUpdateRequest scheduleToCallInNmilisecond:", this.UPDATES_ACCUMULATING_PERIOD, scheduleToCallInNmilisecond); }

        this._cancellAnyAlreadyScheduledSaveCall();
        this._scheduleSaveCall( scheduleToCallInNmilisecond );
    }
};

var TreeModelPersistenceManagerAbstractBase = Class.extend({
    init:function() {
        this.tree = null;

        this.localStorageQuataReached = false;

        this.fullSaveScheduler = new SaveScheduler(this._diff_and_full_performScheduledSave.bind(this), 3000, 8*1000);
    },

    registerTree:function(tree) {
        this.tree = tree
    },

    restoreTree:function( callback ) {
    },

    saveTree:function(isPerformSureSynchronousSave_onViewClose) {
    },

    diff_saveTree:function() {
    },

    saveNow:function() {
        if(this.fullSaveScheduler.timeOfFirstUnsavedUpdate == null) return;

        this.fullSaveScheduler._cancellAnyAlreadyScheduledSaveCall();

        this._diff_and_full_performScheduledSave(true);

        this.fullSaveScheduler.timeOfFirstUnsavedUpdate = null;
    },

    _diff_and_full_performScheduledSave:function(doLocalStorageSave) {
        try { this.diff_saveTree()                                                                                 } catch(e) { console.error("!!! diff_saveTree exception:", e); }
        try { this.saveTree(!!doLocalStorageSave)  } catch(e) { console.error("!!! saveTree exception:", e); }
    },

    _diff_performScheduledSave:function() {
        try { this.diff_saveTree() } catch(e) { console.error("!!! diff_saveTree3 exception:", e); }
    },

    treeUpdated:function() {

        this.fullSaveScheduler.processUpdateRequest();

    },

    EOC:null
});

var TreeModelPersistenceManagerIndexedDB = TreeModelPersistenceManagerAbstractBase.extend({
    restoreTree:function( callback ) {
        readOperationsFromIndexedDB(dataBaseSchemeV34_Default, function(savedOperations) {
            callback( savedOperations ? restoreTreeFromOperations(savedOperations) : null )
        } )
    },

    saveTree:function() {
        saveCurrentSessionAsOperationsToIndexedDbNow();
    },

    EOC:null
});

var TreeModelPersistenceManagerLocalStorage = TreeModelPersistenceManagerAbstractBase.extend({
    restoreTree:function( callback ) {
        var savedData = JSON.parse( localStorage.getItem(currentSessionSnapshotDbKey) );
        callback( (savedData && savedData['node']) ? restoreHierarchyFromJSO(savedData) : null );
    },

    saveTree:function() {
        saveCurrentSessionAsJSONtoLocalStorage();
    },

    EOC:null
});

var TreeModelPersistenceManagerIndexedDBAndFilesystem = TreeModelPersistenceManagerAbstractBase.extend({
    restoreTree:function( callback___________ ) {






        readOperationsFromIndexedDB( dataBaseSchemeV34_Default, function(indexedDbSavedOperations_v34) {


            chrome.storage.local.get("lastSessionSnapshotSaveTime", (result) => {
                continueTreeInitialization(result.lastSessionSnapshotSaveTime);
            });

            function continueTreeInitialization(lastSessionSnapshotSaveTime) {
                try {
                if(console) console.log("localStorage.lastSessionSnapshotSaveTime :", (new Date(lastSessionSnapshotSaveTime)).toISOString());                
                if(console) console.log("V34DataSaveTime                          :", (new Date(getV34DataSaveTime(indexedDbSavedOperations_v34))).toISOString());
                } catch (e) {
                    console.log("readOperationsFromIndexedDB lastSessionSnapshotSaveTime V34DataSaveTime",lastSessionSnapshotSaveTime,getV34DataSaveTime(indexedDbSavedOperations_v34));
                }
                
                if(getV34DataSaveTime(indexedDbSavedOperations_v34)) {
                    callback___________(restoreTreeFromOperations(indexedDbSavedOperations_v34) );
                } else {
                    if(console) console.log('TABSOUTLINER FRESH INSTALL');
                    chrome.storage.local.set({ 'install-time': new Date().getTime() });
                    callback___________(restoreTreeFromOperations([]));
                }
            }











        });
    },

    registerTree:function(tree) {
        this._super(tree);


    },

    diff_saveTree:function() {
    },

    saveTree:function(isSynchronousUnscheduledSaveRequested) {
        var sessionDataAsOperations = this.tree.serializeAsOperationsLog();
        chrome.storage.local.set({ 'lastSessionSnapshotSaveTime':    sessionDataAsOperations[sessionDataAsOperations.length-1]['time'] });
        chrome.storage.local.set({ 'lastSavedSessionSnapshotLength': sessionDataAsOperations.length });

        


        setTimeout(function() { saveToDefaultIndexedDB(currentSessionSnapshotDbKey,   sessionDataAsOperations) } ,1);


    },

    EOC:null
});


function backupSessionDataInWebSQL(dataString, op_array_len) {
    var db = openDatabase('backupdb', '1.0', 'Tree Backup', 20 * 1024 * 1024);
    db.transaction(function (tx) {
      tx.executeSql('CREATE TABLE IF NOT EXISTS current_session_snapshot (id unique, timestamp, op_array_len, data)');
      tx.executeSql('INSERT OR REPLACE INTO current_session_snapshot (id, timestamp, op_array_len, data) VALUES (?, ?, ?, ?)', [1, Date.now(), op_array_len, dataString]);
    });
}

function readSessionDataBackupFromWebSQL( callback ) {
    var db = openDatabase('backupdb', '1.0', 'Tree Backup', 20 * 1024 * 1024);
    db.readTransaction(function (tx) {
        tx.executeSql('SELECT * FROM current_session_snapshot WHERE id == 1', [], function (tx, results) {
            var result = results.rows.item(0);
            if(!result) {
                if(console) console.log("WEBSQL backup read error - result is empty");
                callback(null);
            } else {
                try { var operations = JSON.parse(result.data); } catch(parseError) { callback(parseError); }
                callback(operations);
            }
        }, function (error) {
            if(console) console.log("WEBSQL executeSql error:", error);
            callback(null);
        } );
    });

}

function getV34DataSaveTime(operations) {
    if(isValidV34Data_endNodeIsEof(operations))
        {return operations[operations.length-1]['time'];}

    return NaN;
}

function isValidV34Data_endNodeIsEof(operations) {
    return operations &&
           operations.length &&
          (operations.length >= 2) &&
          (operations[0]['type'] == DbOperations.OperationsEnum.NODE_NEWROOT) &&
          (operations[operations.length-1]['type'] == DbOperations.OperationsEnum.EOF);
}

function performBackups(sessionDataAsOperations, localStorageFieldForLastBackupTimestamp, timeBetweenBackups, backupFilePrefix, howManyBackupsHandle) {
    var lastBackupTime = Number(localStorage[localStorageFieldForLastBackupTimestamp] || 0);
    if( Math.abs(Date.now() - lastBackupTime) > timeBetweenBackups ) {
        localStorage[localStorageFieldForLastBackupTimestamp] = Date.now();
        setTimeout(function() { saveSessionDataAsFile(backupFilePrefix+Date.now()+"-"+sessionDataAsOperations.length+".json", sessionDataAsOperations, function onwriteend() {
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

function consoleLoglistOfAllFiles() {
    listAllFiles(function(entries){
        console.log('- Files -------------------------------');
        for(var i = 0; i < entries.length; i++)
            {console.log(entries[i].name);}
    });
}

function listAllFiles(callback_listResults) {
    webkitRequestFileSystem(PERSISTENT, 1024*1024, onInitFs_listAllFiles, fsErrorHandler);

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

function ActiveSession(continueCallback) {
    this.treeModel = null;


    this.treeModelPersistenceManager = new TreeModelPersistenceManagerIndexedDBAndFilesystem();


    var _this = this;

    this.treeModelPersistenceManager.restoreTree( function(restoredHierarchy) {
        var rootNode = restoredHierarchy;
        if(!rootNode) rootNode = new NodeSession();


        _this.treeModel = extentToTreeModel([rootNode], _this.treeModelPersistenceManager, viewsCommunicationInterface);


        _this.asyncSynchronizeTreeWithOpenWindowsList( function continueInit() {
            _this.registerChromeEventsListeners();

            continueCallback();
        });

    });
}

ActiveSession.prototype = {
    applyOnRemovedRecordedBeforeLastSessionExit : function() {
        try {
            var tabOnRemovedEvents = this.onRemovedTracker.getTabsOnRemovedEventsFromLastSession();
            var tabOnRemovedIds = Object.keys(tabOnRemovedEvents);
            for(var i = 0; i < tabOnRemovedIds.length; i++) {
                var closedTabId = tabOnRemovedIds[i];
                var closedTabClosingInfo = tabOnRemovedEvents[closedTabId];
                if(console)console.log("APPLY CT", closedTabId, JSON.stringify(closedTabClosingInfo));
                this.treeModel.onActiveTabRemoved(closedTabId, closedTabClosingInfo, true);
            }

            var winOnRemovedEvents = this.onRemovedTracker.getWindowsOnRemovedEventsFromLastSession();
            var winOnRemovedIds = Object.keys(winOnRemovedEvents);
            for(i = 0; i < winOnRemovedIds.length; i++) {
                if(console)console.log("APPLY CW", winOnRemovedIds[i]);
                this.treeModel.onActiveWindowRemoved(winOnRemovedIds[i], true);
            }
        } catch(e) {

            console.error("ERROR ! AORRBRS", e);
            console.log(e['message']);
            console.log(e['stack']);
        }
    },

    asyncSynchronizeTreeWithOpenWindowsList : function( doneCallback ) {
        var _this = this;
        chrome.windows.getAll({ 'populate': true }, function(chromeActiveWindowObjectsList) {


            var listOfTabNodesThatMustBeConvertedToSaved = [];
            forEachNodeInTree_noChangesInTree(_this.treeModel, function(node) {
                if(node.updateChromeTabObjOrRequestConvertToSavedIfNotInActiveList)
                    {node.updateChromeTabObjOrRequestConvertToSavedIfNotInActiveList(chromeActiveWindowObjectsList, listOfTabNodesThatMustBeConvertedToSaved);}
            });

            listOfTabNodesThatMustBeConvertedToSaved.forEach(function(tabNode) { tabNode.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeTabSavedAfterCrash(tabNode.chromeTabObj) ) } );


            var listOfWindowNodesThatMustBeConvertedToSaved = [];
            var crashedSavedPopupWindowNodes = [];
            forEachNodeInTree_noChangesInTree(_this.treeModel, function(node) {
                if(node.updateChromeWindowObjOrConvertToSavedIfNoActiveTabNodesCreated)
                    {node.updateChromeWindowObjOrConvertToSavedIfNoActiveTabNodesCreated(chromeActiveWindowObjectsList, listOfWindowNodesThatMustBeConvertedToSaved);}
            });

            listOfWindowNodesThatMustBeConvertedToSaved.forEach(function(windowNode) {
                var newNode = windowNode.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeWindowSavedAfterCrash(windowNode.chromeWindowObj) );

                if(newNode.chromeWindowObj && newNode.chromeWindowObj.type && newNode.chromeWindowObj.type == 'popup') {
                    var crashedSavedPopupWinNode = newNode;
                    if(crashedSavedPopupWinNode.subnodes.length === 1 ) {
                        var crashedPopupTab = crashedSavedPopupWinNode.subnodes[0];
                        if( crashedPopupTab.subnodes.length === 0 &&
                            !crashedPopupTab.isCustomMarksPresent() &&
                            !crashedSavedPopupWinNode.isCustomMarksPresent() ) crashedSavedPopupWinNode.removeOwnTreeFromParent();
                    }
                }
            });


            chromeActiveWindowObjectsList.forEach( function(chromeWindowObj){
                   if( !chromeWindowObj.isUsedByNode ) _this.fromChrome_onWindowCreated(chromeWindowObj);
                   else delete chromeWindowObj.isUsedByNode;

                   chromeWindowObj.tabs.forEach( function(chromeTabObj){
                        if( !chromeTabObj.isUsedByNode ) _this.fromChrome_onTabCreated(chromeTabObj);
                        else delete chromeTabObj.isUsedByNode;
                   } );

                   if(chromeWindowObj.haveActiveTabNodesInTree) delete chromeWindowObj.haveActiveTabNodesInTree;
            } );


            forEachNodeInTree_noChangesInTree(_this.treeModel, function(node) {
                if(node.onAfterCrashRestorationDone) node.onAfterCrashRestorationDone();
            });

            doneCallback();
        });
    },

    registerChromeEventsListeners : function () {

        if(debugLogChromeOperations) {
            chrome.tabs.onCreated.addListener(          function(tab)                            { console.log('Tab onCreated tabid:' + tab.id + '; url:' + tab.url, tab)} );
            chrome.tabs.onRemoved.addListener(          function(tabId, isWindowClosing )        { console.log('Tab onRemoved tabid:' + tabId + '; isWindowClosingInformation:', isWindowClosing)} );
            chrome.tabs.onAttached.addListener(         function(tabId, attachInfo)              { console.log('Tab onAttached tabid:' + tabId + '; attached to windowid:' + attachInfo.newWindowId, attachInfo)} );
            chrome.tabs.onDetached.addListener(         function(tabId, detachInfo)              { console.log('Tab onDetached tabid:' + tabId + '; detached from windowid:' + detachInfo.oldWindowId, detachInfo)} );
            chrome.tabs.onMoved.addListener(            function(tabId, info)                    { console.log('Tab onMoved tabid:' + tabId, info)} );
            chrome.tabs.onUpdated.addListener(          function(tabId, changeInfornamtion, tab) { console.log('Tab onUpdated tabid:' + tabId + '; url: ' + changeInfornamtion.url + '; status: ' + changeInfornamtion.status + '; favicon url : ' + tab.favIconUrl + '; changeInfornamtion:', changeInfornamtion, '; tab:', tab)} );
            chrome.tabs.onReplaced.addListener(         function(addedTabId, removedTabId)       { console.log('Tab onReplaced addedTabId:',addedTabId, 'removedTabId:',removedTabId)} );
            chrome.tabs.onActivated.addListener(        function(activeInfo)                     { console.log('Tab onActivated activeInfo:', activeInfo)} );
            chrome.windows.onCreated.addListener(       function(windowObj)                      { console.log('Window onCreated winid:' + windowObj.id, windowObj)} );
            chrome.windows.onRemoved.addListener(       function(windowId)                       { console.log('Window onRemoved winid:' + windowId)} );
            chrome.windows.onFocusChanged.addListener(  function(windowId)                       { console.log('Window onFocusChanged winid:' + windowId + ' got focus')} );


        }

        chrome.tabs.onCreated.addListener(          this.fromChrome_onTabCreated          .bind(this) );
        chrome.tabs.onRemoved.addListener(          this.fromChrome_onTabRemoved          .bind(this) );
        chrome.tabs.onAttached.addListener(         this.fromChrome_onTabAttached         .bind(this) );
        chrome.tabs.onDetached.addListener(         this.fromChrome_onTabDetached         .bind(this) );
        chrome.tabs.onMoved.addListener(            this.fromChrome_onTabMoved            .bind(this) );
        chrome.tabs.onUpdated.addListener(          this.fromChrome_onTabUpdated          .bind(this) );
        chrome.tabs.onReplaced.addListener(         this.fromChrome_onTabReplaced         .bind(this) );
        chrome.tabs.onActivated.addListener(        this.fromChrome_onTabActivated        .bind(this) );
        chrome.windows.onCreated.addListener(       this.fromChrome_onWindowCreated       .bind(this) );
        chrome.windows.onRemoved.addListener(       this.fromChrome_onWindowRemoved       .bind(this) );
        chrome.windows.onFocusChanged.addListener(  this.fromChrome_onWindowFocusChanged  .bind(this) );


    },


    
    fromChrome_onTabReplaced : function(addedTabId, removedTabId) {
        logCwilorestore("fromChrome_onTabReplaced")({addedTabId, removedTabId});
        var newTabNode = this.treeModel.onTabIdReplaced(removedTabId, addedTabId);
        if(!newTabNode) return;

        chrome.tabs.get(newTabNode.chromeTabObj.id, function(chromeTabObj) {
            if(chromeTabObj) newTabNode.updateChromeTabObj( chromeTabObj )
        });
    },



    fromChrome_onTabCreated : function(chromeTabObj) {
        logCwilorestore("fromChrome_onTabCreated")(chromeTabObj);
        return this.treeModel.fromChrome_onTabCreated(chromeTabObj);
    },

    fromChrome_onWindowCreated : function(chromeWindowObj) {
        logCwilorestore("fromChrome_onWindowCreated")(chromeWindowObj);
        return this.treeModel.fromChrome_onWindowCreated(chromeWindowObj);
    },

    fromChrome_onTabAttached : function(tabId, attachInfo) {
        logCwilorestore("fromChrome_onTabAttached tabId:" + tabId)(attachInfo);

        let relateNewTabToOpener = true;

            var windowNode = this.treeModel.findActiveWindow(attachInfo.newWindowId);
            if(!windowNode)
            {
                console.error("ERROR fromChrome_onTabAttached attachInfo.newWindowId has no coresponding windowNode in tree");
                return;
            }

            var corespondingTabNodeInTargetWindow = windowNode.findAlifeTabInOwnTabsById(tabId);

            if(corespondingTabNodeInTargetWindow)
            {
                if(debugLogChromeOperations) console.log("This Is Tabs Move Initiated By Our Extention Or Chrome Initiated In One Window ReAttach");

                var corespondingTabNodeInTargetWindow_chromeTabObj = corespondingTabNodeInTargetWindow.chromeTabObj;

                if(corespondingTabNodeInTargetWindow_chromeTabObj.windowId === attachInfo.newWindowId)
                {
                    if(debugLogChromeOperations) console.log("This Is Tabs Move Inside One Window because of Initiated By Chrome Reattach");

                    if(attachInfo.newPosition !== corespondingTabNodeInTargetWindow_chromeTabObj.index)
                        {this.chromeInitiated_moveTabNode(tabId, {'fromIndex':corespondingTabNodeInTargetWindow_chromeTabObj.index, 'toIndex':attachInfo.newPosition, 'windowId':attachInfo.newWindowId}, relateNewTabToOpener);}
                }
                else
                {
                    if(debugLogChromeOperations) console.log("This Is Tabs Move Initiated By Our Extention, between different tabsOrganizers");

                    corespondingTabNodeInTargetWindow_chromeTabObj.active   = false;
                    corespondingTabNodeInTargetWindow_chromeTabObj.windowId = attachInfo.newWindowId;
                    corespondingTabNodeInTargetWindow_chromeTabObj.index    = attachInfo.newPosition;

                    corespondingTabNodeInTargetWindow.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeTabActive( corespondingTabNodeInTargetWindow_chromeTabObj ) );
                }

                windowNode.fromChrome_onAlifeTabAppearInHierarchy();
            }
            else
            {
                if(debugLogChromeOperations) console.log("This Crome Initiated Dettach-Attach between different windows");

                this.chromeInitiated_moveTabNode(tabId, {'toIndex':attachInfo.newPosition, 'windowId':attachInfo.newWindowId}, relateNewTabToOpener );
            }

    },

    fromChrome_onTabRemoved : function(tabId, isWindowClosingInfo) {
        logCwilorestore("fromChrome_onTabRemoved tabId:" + tabId)(isWindowClosingInfo);
        if(isWindowClosingInfo && !isWindowClosingInfo['windowId'])
            {isWindowClosingInfo['windowId'] = this.treeModel.findActiveWindowIdForTabId(tabId);}


        this.treeModel.onActiveTabRemoved(tabId, isWindowClosingInfo);
    },

    fromChrome_onWindowRemoved : function(windowId) {
        logCwilorestore("fromChrome_onWindowRemoved windowId:" + windowId)();

        this.treeModel.onActiveWindowRemoved(windowId);
    },

    fromChrome_onTabDetached : function(tabId, detachInfo) {
        logCwilorestore("fromChrome_onTabDetached tabId:" + tabId)(detachInfo);
    },

    fromChrome_onTabMoved : function(tabId, moveInfo) {
        logCwilorestore("fromChrome_onTabMoved tabId:" + tabId)(moveInfo);
        let relateNewTabToOpener = true;
            this.chromeInitiated_moveTabNode(tabId, moveInfo, relateNewTabToOpener);
    },

    fromChrome_onTabActivated : function(activeInfo) {
        logCwilorestore("fromChrome_onTabActivated")(activeInfo);
        this.treeModel.setActiveTabInWindow(activeInfo['tabId'], activeInfo['windowId']);
    },

    fromChrome_onTabUpdated : function(tabId, changeInfornamtion, chromeTabObj) {
        logCwilorestore("fromChrome_onTabUpdated tabId:" + tabId)(changeInfornamtion, chromeTabObj);

        lastSeenTabs[chromeTabObj.id] = chromeTabObj;

        var tabModel = this.treeModel.findActiveTab(tabId);
        if(tabModel)
        {
            this.requestTabNodeUpdate_getFaviconHack(tabModel, changeInfornamtion.status);
        }
        else
        {
            if(isRemovedTabIdUnexpected(tabId))
                {console.error("ERROR NOT ! OTUPD #qwve#  ", tabId, chromeTabObj);}
            else
                {supressUnexpectedRemovedTabIdErrorFor(tabId);}
        }
    },

    fromChrome_onWindowFocusChanged : function(windowId) {
        logCwilorestore("fromChrome_onWindowFocusChanged windowId:" + windowId)();
        console.log(`XXX CWILORESTORE SCHEDULESCROLL: windowId:${windowId}, winIdsForWhichNeedSkipScrollToView:${JSON.stringify(Array.from(winIdsForWhichNeedSkipScrollToView.entries()))});`);              
        if( windowId !== -1) {
            setTimeout(this.postponed_updateFocusedWindowState, 100, this, windowId);
        }
    },

    postponed_updateFocusedWindowState : function(_this, windowId) {

        getTabs(windowId)
            .then((tabsList) => {
                if(!tabsListContainOurViews(tabsList)) {
                    getOption('doNotAutoscroll').then( (doNotAutoscroll) => {
                        var skipCount = winIdsForWhichNeedSkipScrollToView.get(windowId) || 0;
                        var hasSkipRequest = skipCount > 0;
                        var scrollToView = !((doNotAutoscroll || hasSkipRequest));
                        _this.treeModel.setFocusedWindow(windowId, scrollToView);           
                        console.log(`XXX CWILORESTORE DOSCROLL: _this.treeModel.setFocusedWindow(windowId:${windowId}, scrollToView:${scrollToView}); winIdsForWhichNeedSkipScrollToView:${JSON.stringify(Array.from(winIdsForWhichNeedSkipScrollToView.entries()))}`);              
                        
                        if (hasSkipRequest) {
                            if (skipCount === 1) winIdsForWhichNeedSkipScrollToView.delete(windowId);
                            else                 winIdsForWhichNeedSkipScrollToView.set(windowId, skipCount - 1);
                        }
                    });
                }   
            })
            .catch((error) => {
                console.error('Error fetching tabs:', error);
            });
    },

    requestTabNodeUpdate_getFaviconHack : function(tabModel, changeInfornamtion_status) {

        if(!tabModel.parent) return;

        var _this = this;
        var DO_ONE_MORE_TRY_IF_NOFAVICON_AGAIN = "do one more try";
        var DO_ONE_MORE_TRY_IF_NOFAVICON_AGAIN_FINAL = "do one more try, final one";
        var STOP_TRYING_TO_OBTAIN_FAVICON = "stop trying";

        chrome.tabs.get(tabModel.chromeTabObj.id, function(chromeTabObj) {
            if(chromeTabObj)
            {
                tabModel.updateChromeTabObj( chromeTabObj );


                if(chromeTabObj.favIconUrl === undefined && chromeTabObj.url !== 'chrome://newtab/')
                {
                    if(changeInfornamtion_status === "complete")
                        {setTimeout(  function(){_this.requestTabNodeUpdate_getFaviconHack(tabModel, DO_ONE_MORE_TRY_IF_NOFAVICON_AGAIN) }, 600 );}

                    if(changeInfornamtion_status === DO_ONE_MORE_TRY_IF_NOFAVICON_AGAIN)
                        {setTimeout(  function(){_this.requestTabNodeUpdate_getFaviconHack(tabModel, STOP_TRYING_TO_OBTAIN_FAVICON) }, 1100 );}



                }
            }
            else
            {
                console.log("CERROR ! NOCT RTNUGFH");

            }

        });
    },

    chromeInitiated_moveTabNode : function(tabId, moveInfo, relateNewTabToOpener) {
        var nodeModelForMovedTab = this.treeModel.findActiveTab(tabId);
        var nodeModelForAffectedWindow = this.treeModel.findActiveWindow(moveInfo.windowId);

        if(!nodeModelForMovedTab) {
            console.error("ERROR############# onMove # Cannot find tab in tree with tabid: "+ tabId);
            return;
        }
        if(!nodeModelForAffectedWindow) {
            console.error("ERROR############# onMove # Cannot find window in tree with windowId: "+ moveInfo.windowId);
            return
        }

        if(nodeModelForMovedTab === nodeModelForAffectedWindow.findAlifeTabInOwnTabsByIndex(moveInfo.toIndex)) {
            if(debugLogChromeOperations) console.log("chromeInitiated_moveTabNodeInSameWindow called with toIndex which is same as node already have in tree - IGNORE");
            return;
        }

        var deletedActiveTabNode_chromeTabObj = nodeModelForMovedTab.chromeTabObj;

        this.treeModel.onActiveTabRemoved(deletedActiveTabNode_chromeTabObj.id, false, false);

        deletedActiveTabNode_chromeTabObj.windowId = moveInfo.windowId;
        deletedActiveTabNode_chromeTabObj.index    = moveInfo.toIndex;

        var newActiveTabNode = nodeModelForAffectedWindow.fromChrome_onTabCreated(deletedActiveTabNode_chromeTabObj, !!relateNewTabToOpener);

        this.requestTabNodeUpdate_getFaviconHack(newActiveTabNode, "complete");
    },

    END: null
};

const TABS_OUTLINER_DEFAULT_WIDTH = 400;

function cloneTabsOutlinerView( tabsOutlinerInitiatorWindow_outerWidth, tabsOutlinerInitiatorWindow_screenX, sourceViewPageYOffset ) {
    getDisplayWorkAreaBounds( ( primaryDisplayWorkArea) => {
        var createData =  {
            url: chrome.runtime.getURL('activesessionview.html') + "?type=clone&yo="+sourceViewPageYOffset,
            type: 'normal',
            left: tabsOutlinerInitiatorWindow_outerWidth + tabsOutlinerInitiatorWindow_screenX + 1,
            width:TABS_OUTLINER_DEFAULT_WIDTH,
            top:primaryDisplayWorkArea.top + 1,
            height:primaryDisplayWorkArea.height -1 -1,
            focused:true
        };
    
        if(createData.left + createData.width > primaryDisplayWorkArea.width) delete createData.left;
    
        chrome.windows.create(createData, null);

    });
}

function createNewActiveSessionViewWin( focusNodeId, altFocusNodeId, scrollToViewWinId, newWindowCreatedCallback, donecallback ) {
    getDisplayWorkAreaBounds( ( primaryDisplayWorkArea) => {
        const isWin10_11 = navigator.userAgent.includes('Windows NT 10.0');

        var createData =  {
            'url': chrome.runtime.getURL('activesessionview.html') + "?type=main&focusNodeId="+focusNodeId+"&altFocusNodeId="+altFocusNodeId+"&scrollToViewWinId="+scrollToViewWinId ,
            'type': 'popup',
            'left':primaryDisplayWorkArea.left + 1,
            'top':primaryDisplayWorkArea.top + 1,
            'width':TABS_OUTLINER_DEFAULT_WIDTH,
            'height':primaryDisplayWorkArea.height -1  -1 ,
            'focused':true
        };

        if(isWin10_11) {
            createData.top += 6;
            createData.height -= 5;
        }


        if(false)
            {if(localStorage['MainViewLastClosedPos']) {
                try{
                    var oldpos = JSON.parse(localStorage['MainViewLastClosedPos']);
                    createData.left = oldpos['x'];
                    createData.top = oldpos['y'];
                    createData.width = oldpos['w'];
                    createData.height = oldpos['h'];
                } catch(e) {}
            }}

        chrome.windows.create(createData, function(chromeWindowObj){
            if(createData['height'] !== chromeWindowObj.height) {
                var updateData =  {
                        'width':createData['width'],
                        'height':createData['height']
                    };
                chrome.windows.update(chromeWindowObj.id, updateData, null);
            }
            newWindowCreatedCallback(chromeWindowObj);
            donecallback(chromeWindowObj.id);
        });
    });
}

function preventScrollToViewInNextOnFocusChangeForWinId(winId) {
    var currentCount = winIdsForWhichNeedSkipScrollToView.get(winId) || 0;
    winIdsForWhichNeedSkipScrollToView.set(winId, currentCount + 1);
    console.log(`XXX CWILORESTORE PREVENTSCROLL: preventScrollToViewInNextOnFocusChangeForWinId(winId:${winId}) count:${currentCount + 1}`);
}

function focusWindow(winId, dontScrollToView) {
    if(!winId) return;
    if(dontScrollToView) preventScrollToViewInNextOnFocusChangeForWinId(winId);

    chrome.windows.update(winId, {'focused':true});
}

function focusTab(winId, tabId, donecallback, dontScrollToView) {
    if(dontScrollToView) preventScrollToViewInNextOnFocusChangeForWinId(winId);

    chrome.tabs.update(tabId, {'selected': true}, function(chromeTabObj) {
        focusWindow(chromeTabObj.windowId, dontScrollToView);
        if(donecallback) donecallback(chromeTabObj.windowId);
    });
}

function focusTabIfAliveCreateIfAbsent(winId, tabId, focusNodeId, altFocusNodeId, scrollToViewWinId, createMethod, focusMethod, newWindowCreatedCallback, donecallback){
    chrome.windows.getAll({'populate':true}, function(windowsList) {
        var ourWindow = windowsList.filter( function(chromeWindowObj){ return chromeWindowObj.id === winId } );
        if( ourWindow.length >= 1 )
        {
            var ourChromeWindowObj = ourWindow[0];
            if( ourChromeWindowObj.tabs.some(function(chromeTabObj){ return chromeTabObj.id === tabId }) )
                {focusMethod(winId, tabId, donecallback);}
            else
                {createMethod(focusNodeId, altFocusNodeId, scrollToViewWinId, newWindowCreatedCallback, donecallback);}
        }
        else
        {
            createMethod(focusNodeId, altFocusNodeId, scrollToViewWinId, newWindowCreatedCallback, donecallback);
        }
    });
}

function updateBrowserActionTitle() {
    calculateNumberOfTabsAndWindow(setStatsInBrowserActionTitle);
}

function setStatsInBrowserActionTitle(tabsCount, windowsCount) {
    chrome.action.setBadgeText({'text': ""+tabsCount});
    chrome.action.setTitle({'title': ""+windowsCount+" windows / "+tabsCount+" tabs"});
}

function calculateNumberOfTabsAndWindow(callback) {
    chrome.windows.getAll({'populate':true}, function(windowsList) {
        var windowsCount = windowsList.length;
        var tabsCount    = 0;
        windowsList.forEach( function(w){ tabsCount += w.tabs.length} );

        callback(tabsCount, windowsCount);
    });
}

function isThisWindowContainOurExtentionViews(windowId) {
    return false;
    var views = chrome.extension.getViews({windowId});
    return (views && views.length > 0);
}

function supressUnexpectedRemovedTabIdErrorFor(id) {
    notUnexpectedRemovedTabsIds.push(id);
}
function supressUnexpectedRemovedWindowIdErrorFor(id) {
    notUnexpectedRemovedWindowsIds.push(id);
}
function isIdUnexpected(notUnexpectedIds, id) {
    var i = notUnexpectedIds.indexOf(id);
    if(i >= 0)
        {return false;}
    return true;
}
function isRemovedTabIdUnexpected(id) {
    return isIdUnexpected(notUnexpectedRemovedTabsIds, id);
}
function isRemovedWindowIdUnexpected(id) {
    return isIdUnexpected(notUnexpectedRemovedWindowsIds, id);
}

function openTabsOutlinerMainView() {
    getLastFocusedTabIdAndWindowId(createOrFocusTabsOutlinerTab);
}

function getLastFocusedTabIdAndWindowId(callback) {
    chrome.windows.getLastFocused({'populate':true}, function(chromeWindowObj) {
        var selectedTabId    = getSelectedTabIdInWindowObj(chromeWindowObj);
        var selectedWindowId = chromeWindowObj && chromeWindowObj.id;
        callback( selectedTabId, selectedWindowId );
    });
}

function getSelectedTabIdInWindowObj(chromeWindowObj) {
    if(!chromeWindowObj)         return undefined;
    if(!chromeWindowObj['tabs']) return undefined;

    var selectedTabId = chromeWindowObj['tabs'][0] && chromeWindowObj['tabs'][0].id;
    for(var i = 0; i < chromeWindowObj['tabs'].length; i++)
        {if(chromeWindowObj['tabs'][i]['selected']) selectedTabId = chromeWindowObj['tabs'][i].id;}

    return selectedTabId;
}

function browserAction_onClicked(clickedChromeTabObj) {
    createOrFocusTabsOutlinerTab(clickedChromeTabObj.id,  clickedChromeTabObj.windowId);
}

function createOrFocusTabsOutlinerTab(clickedChromeTabObj_id,  clickedChromeTabObj_windowId, continueCallback) {

    var focusOpenTabNodeId = clickedChromeTabObj_id;
    var altFocusNodeId = clickedChromeTabObj_windowId;
    var scrollToViewWinId = clickedChromeTabObj_windowId;

    focusTabIfAliveCreateIfAbsent(
        mainActiveSessionViewWinId,
        mainActiveSessionViewTabId,
        focusOpenTabNodeId, altFocusNodeId, scrollToViewWinId,
        createNewActiveSessionViewWin,
        focusTab,
        function newWindowCreatedCallback(chromeWindowObj) {
            mainActiveSessionViewWinId = chromeWindowObj.id;
            chrome.tabs.query({ windowId: chromeWindowObj.id }, function(tabsList) {
                mainActiveSessionViewTabId = tabsList[0].id;
            });

            activeSession.treeModel.setFocusedWindow(clickedChromeTabObj_windowId, true);
        },
        function doneCallback(tabsOutlinerViewWindowId) {


            viewsCommunicationInterface.viewPorts.forEach( (port) => { try {request2bkg_selectTreeNodePlusScrollToNodeOnBrowserActionBtnClick({scrollToVieWinId: scrollToViewWinId, focusTabId: focusOpenTabNodeId}, port)} catch (e) {console.error(e)} } );

            if(continueCallback) continueCallback(clickedChromeTabObj_id,  clickedChromeTabObj_windowId, tabsOutlinerViewWindowId);
        }
    );
}





function clickHandler(e, tab) {
    console.log( e.pageUrl, e.selectionText, e.mediaType, e.linkUrl, e.srcUrl, e, tab );
}

function BackgroundInterpagesComunicationStorageForDragedItems() {
    this.tabsOutlinerDraggedModel = null;
}

BackgroundInterpagesComunicationStorageForDragedItems.prototype.setDragedModel = function (model) {
        this.tabsOutlinerDraggedModel = model;
};
BackgroundInterpagesComunicationStorageForDragedItems.prototype.clearDragedModel = function () {
        this.tabsOutlinerDraggedModel = null;
};
BackgroundInterpagesComunicationStorageForDragedItems.prototype.getDragedModel = function () {
        return this.tabsOutlinerDraggedModel;
};

function closeAllWindowsExceptThis(excludedChromeWindowObjId) {
    activeSession.treeModel.getListOfAllActiveWindowNodes().forEach( function(openWindowNode){
        if( openWindowNode.chromeWindowObj.id != excludedChromeWindowObjId )
            {openWindowNode.performChromeRemove(true, true);}
    });
}

function getActiveSessionTreeModel() {
    return activeSession.treeModel;
}


function fsErrorHandler(err){
    console.error('ERROR on file system access. FileError.code:', err['code']);
}


function saveSessionDataAsFile_fsErrorHandler(err){
    console.error('ERROR on file system access. FileError.code:', err['code']);
    window['treeWriteFail'] = true;
}

function saveSessionDataAsFile(filename, sessionData, onwriteend) {
    if(debugLogChromeOperations) if(console) console.log('saveSessionDataAsFile START', filename, new Date().toTimeString());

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


function storeUserSelectedFile(file) {
    userSelectedFileToOpen = file;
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

function saveCurrentSessionAsFileNow(callback) {
    console.time("= Save Tree Total ====");

    console.time("Serialize Tree Full");

    console.time("Serialize Tree");
    var exportData = serializeActiveSessionToOperations();
    console.timeEnd("Serialize Tree");

    console.time("Stringify Tree");
    var exportDataString = JSON.stringify(exportData);
    console.timeEnd("Stringify Tree");

    console.time("Blobify Tree");
    var exportDataBlob = new Blob([exportDataString], { "type" : "application/octet-stream" });
    console.timeEnd("Blobify Tree");
    console.log("data.size:",exportDataBlob.size);

    console.timeEnd("Serialize Tree Full");

    webkitRequestFileSystem(TEMPORARY, exportDataBlob.size+100, fsReady, fsErrorHandler);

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

function processCommand(command) {
    calculateNumberOfTabsAndWindow(function(tabsCount, windowsCount) {
        getLastFocusedTabIdAndWindowId( function(tabId, windowId) {
            if(command == "save_close_current_tab") {
                if(tabsCount <= 1) createOrFocusTabsOutlinerTab(tabId, windowId, saveTab);
                else               saveTab(tabId);
            }

            if(command == "save_close_current_window") {
                if(windowsCount <= 1) createOrFocusTabsOutlinerTab(tabId, windowId, saveWindow);
                else                  saveWindow(tabId, windowId);
            }

            if(command == "save_close_all_windows") {
                createOrFocusTabsOutlinerTab(tabId, windowId, saveAllWindows);
            }
        });
    });

}

function saveTab(tabId) {
    var tabModel = activeSession.treeModel.findActiveTab(tabId);
    if(tabModel)
        {tabModel.performChromeRemove(true);}
    else
        {console.error("ERROR NOT ! STM #qdfhwve#  ", tabId);}

}

function saveWindow(tabId, windowId) {
    var windowModel = activeSession.treeModel.findActiveWindow(windowId);
    if(windowModel)
        {windowModel.performChromeRemove(true, true);}
    else
        {console.error("ERROR NOT ! STM #qdfhwve#  ", tabId);}
}

function saveAllWindows(tabId, windowId, tabsOutlinerViewWinId) {
    closeAllWindowsExceptThis(tabsOutlinerViewWinId);
}


function getIdentityEmailWithoutInteractiveRequestingEmailPermissions( continue_callback ) {
    chrome.identity.getProfileUserInfo( function(userInfo) {
            continue_callback(userInfo);
    });
}


function setLicenseKey(newLicenseKey_base64) {
    var keyObj = unpackLicenseKey(newLicenseKey_base64);

    if(!keyObj || !keyObj['serial'] || !keyObj['timestamp'] || !keyObj['product'] || !keyObj['signature']) return false;

    _addLicenseKeyToLocalStorage(keyObj);
    _addLicenseKeyToSyncStorage(keyObj);

    return true;
}
function unpackLicenseKey(licenseKeyUrlString) {
    var keyString =  atob(decodeURIComponent(licenseKeyUrlString));
    try {
        var keyObj = JSON.parse(keyString);
    } catch(e) {
        return false;
    }

    return keyObj;
}

function packLicenseKey(keyObj) {
    return encodeURIComponent(btoa( JSON.stringify(keyObj) ));
}

async function _addLicenseKeyToLocalStorage(keyObj, isFromSyncStorage) {

    var keysArray  = (await chrome.storage.local.get('licenseKeys')).licenseKeys || [];
    let keysArray_ = keysArray.filter(function(obj) { return obj.serial != keyObj.serial});
    keysArray_.push(keyObj);

    chrome.storage.local.set({ 'licenseKeys': keysArray_ });

    if(keysArray_.length > keysArray.length) {
        return true;
    } 
        return false;
    
}


async function getLicenseKeys() {
    let localKeys = (await chrome.storage.local.get('licenseKeys')).licenseKeys;
    let syncKeys = (await chrome.storage.sync.get('licenseKeys')).licenseKeys;
    return (syncKeys || []).concat(localKeys || []);
}


async function console_log_licenseKeysLinks(console) {
    var keys = (await chrome.storage.local.get('licenseKeys')).licenseKeys || [];
    keys.forEach(function(key){
        console.log(key);
        console.log("Key Apply URL:");
        console.log(chrome.runtime.getURL('options.html')+'?setkey='+packLicenseKey(key));
    });
}


function checkLicenseKeySignature_promise(licenseKeyObj) {
    var message   = licenseKeyObj.timestamp+licenseKeyObj.serial+licenseKeyObj.product;
    var signature = licenseKeyObj.signature;

    return new Promise( function(resolve, reject) {
                            SignatureValidator.isMessageSignatureValid_promise(message, signature)
                            .then(function(isValid){ 
                                if(isValid)
                                    {resolve(licenseKeyObj);}
                                else
                                    {reject(licenseKeyObj);}
                            });
                      });
}

async function isLicenseKeySignatureValid(licenseKeyObj) {
    var message   = licenseKeyObj.timestamp+licenseKeyObj.serial+licenseKeyObj.product;
    var signature = licenseKeyObj.signature;

    return  SignatureValidator.isMessageSignatureValid_promise(message, signature);
}

async function getAnyValidLicenseKey(licenseKeysArray, userEmail) {
    let serialNumber = await calculateSerialNumber_promise(userEmail);

    var thisSerialLicenseKeys = ( licenseKeysArray.filter(function(key) { return key.serial == serialNumber}) ); 
    for(let i = 0; i < thisSerialLicenseKeys.length;i++) {
        if(thisSerialLicenseKeys[i].serial == serialNumber && await isLicenseKeySignatureValid(thisSerialLicenseKeys[i])) 
            {return thisSerialLicenseKeys[i];}
    }   

    return null;
}

async function checkAndUpdateLicenseStatusInAllViews( onSignInChanged_accountInfo, onSignInChanged_isSignedIn ) {
    notifyAllViews_validLicenseState({
        'isLicenseValid': true,
        'isUserEmailAccessible': true,
        'isLicenseKeyPresent': true,
        'userInfoEmail': null,
        'licenseKey': null,
        onSignInChanged_isSignedIn
    });
    if (typeof activateGdriveBackupScheduler === 'function') {
        activateGdriveBackupScheduler();
    }
}


function notifyAllViews_validLicenseState(licenseStateValues ) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_setLicenseState_valid', licenseStateValues});
}
function notifyAllViews_invalidLicenseState_KeyPresentIdentityIsAccesibleButNotMatchTheLicenseKey(licenseStateValues) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_setLicenseState_invalid_KeyPresentIdentityIsAccesibleButNotMatchTheLicenseKey', licenseStateValues});
}
function notifyAllViews_invalidLicenseState_KeyPresentButChromeIsNotSignedIn(licenseStateValues) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_setLicenseState_invalid_KeyPresentButChromeIsNotSignedIn', licenseStateValues});
}
function notifyAllViews_invalidLicenseState_KeyPresentChromeIsSignedInButNoEmailPermission(licenseStateValues) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_setLicenseState_invalid_KeyPresentChromeIsSignedInButNoEmailPermission', licenseStateValues});
}
function notifyAllViews_invalidLicenseState_NoLicenseKey(licenseStateValues) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_setLicenseState_invalid_NoLicenseKey', licenseStateValues});
}

function optionsChanged_notifyAllViews(changedOption) {
    viewsCommunicationInterface.postMessageToAllViews({command:'msg2view_optionsChanged_message', changedOption});
}

function getArrayFromLocalStorage(arrayName) {
    try {
        var r = JSON.parse(localStorage[arrayName]);
    } catch(e) {
        r = [];
    }

    return r;
}

function setArrayToLocalStorage(arrayName, arrayObj) {
    localStorage[arrayName] = JSON.stringify(arrayObj);
}

function firstUseOfEventMark(eventTitle) {
    var alreadyFiredEventsArray = getArrayFromLocalStorage('alreadyFiredEventsArray');

    if( alreadyFiredEventsArray.some(function(item){ return item == eventTitle }) ) {
        return 'N';
    } 
        alreadyFiredEventsArray.push(eventTitle);
        setArrayToLocalStorage('alreadyFiredEventsArray', alreadyFiredEventsArray);
        return 'Y';
    
}

function pad4(n) {
    var padding = "0000";
    return (padding + n).slice(-padding.length);
}
function beforeAfter(n) {
    if(n > 0)
        {return 'B'+pad4( n | 0);}
    return 'A'+pad4(-n | 0);
}
function getInstallTimestamp() {
    return Number(localStorage['install']);
}

function msecondsInstalledBeforePaidRelease() {
    return (new Date(2015, 9, 28)).getTime() - (getInstallTimestamp() || 0);
}

function getInstanceInstallDayDimension() {
    return getInstallDimension(   24*60*60*1000);
}
function getInstanceInstallWeekDimension() {
    return getInstallDimension( 7*24*60*60*1000);
}
function getInstanceInstallMonthDimension() {
    return getInstallDimension(30*24*60*60*1000);
}

function getInstallDimension(k) {
    if(!getInstallTimestamp()) return 'NONE';
    var days_weeks_months = msecondsInstalledBeforePaidRelease() / k;
    return beforeAfter(days_weeks_months);
}










function ga_screenview(screenName) {
    var page = '/'+screenName.replace(/ /g,'');


    ga('set', {'location': window.location.protocol + '//' + window.location.hostname + page } );

    ga('set', {page, 'title': screenName } );
    ga('send', 'pageview', setFirstUseDimension('pageview@' + screenName));
}


function incrementLocalStorageValue(valueName) {
    var v = Number(localStorage['valueName']) || 0;
    localStorage[valueName] = ++v;
}

function setFirstUseDimension(titleForFirstUseCheck) {
    return { 'dimension2': firstUseOfEventMark(titleForFirstUseCheck) };
}


function ga_event_access_states(eventTitle, chromeSignedInState, emailGrantedState, gdriveAccessGrantedState) {
    if(chromeSignedInState)        ga_set_access_state_dimension('dimension9',  'profile_sign_in', chromeSignedInState);

    if(emailGrantedState)          ga_set_access_state_dimension('dimension10', 'email_access',    emailGrantedState);

    if(gdriveAccessGrantedState)   ga_set_access_state_dimension('dimension11', 'gdrive_access',   gdriveAccessGrantedState);

    ga_event(eventTitle);
}

function ga_set_access_state_dimension(dimensionId, dimensionStateName, newDimensionState) {
    ga_signin_state_dimension(dimensionStateName, newDimensionState);
    ga('set', dimensionId, get_signin_state_dimension(dimensionStateName));
}


function ga_signin_state_dimension(dimensionName, newState) {
    var currentState = get_signin_state_dimension(dimensionName);

    if(currentState.slice(-1) == newState) return;

    if(newState == 'N') {
        if(currentState == 'Y' || currentState == 'NY')
            {localStorage[dimensionName] = 'YN';}
        else
            {localStorage[dimensionName] = 'N';}
        return;
    }

    if(newState == 'Y') {
        if(currentState == 'N' || currentState == 'YN')
            {localStorage[dimensionName] = 'NY';}
        else
            {localStorage[dimensionName] = 'Y';}
        return;
    }

    if(currentState == '-') {
        localStorage[dimensionName] = newState;
        return;
    }
}

function get_signin_state_dimension(dimensionName) {
    return localStorage[dimensionName] || '-';
}

function ga_event_backup_view(eventTitle, errorText) {
    var category = 'Backup View';
    var action   = eventTitle;
    var label    = errorText || "-";
    ga('send', 'event', category, action, label, setFirstUseDimension(category + '#' + action));
}

function ga_event(eventTitle) {
    var category = 'Flow';
    var action   = eventTitle;
    var label    = '-';
    ga('send', 'event', category, action, label, setFirstUseDimension(category + '#' + action) );
}

function ga_event_error(eventTitle, errorText) {
    var category = 'Error';
    var action   = eventTitle;
    var label    = errorText || "-";
    ga('send', 'event', category, action, label, setFirstUseDimension(category + '#' + action + '#' + label) );
}

function ga_event_backup_started(isInteractive) {
    var category = 'Backup';
    var action   = 'Backup Started';
    var label    = isInteractive ? 'Interactive' : 'Auto';
    ga('send', 'event', category, action, label, setFirstUseDimension(category + '#' + action + '#' + label) );

    incrementLocalStorageValue('backup_atemptCount');
}

function ga_event_backup_succeded(backupRequestBodySize) {
    var category = 'Backup';
    var action   = 'Backup Succeded';
    var label    = '-';
    ga('send', 'event', category, action, label, backupRequestBodySize, setFirstUseDimension(category + '#' + action) );


    incrementLocalStorageValue('backup_successCount');
}

function ga_event_backup_error(errorReason) {
    var category = 'Backup';
    var action   = 'Backup Failed';
    var label    = errorReason || '-';
    ga('send', 'event', category, action, label);

    incrementLocalStorageValue('backup_failsCount');
}




function licenseKeyLinkHandler(tabId, changeInfornamtion, tab) {  
    var match = licenseKeyLinkRegExp.exec(tab.url);
    if (match && match[1]) {
        var key = match[1];

        if(key != alreadyDetektedLicenseKey) {
            chrome.tabs.create({ 'url' : chrome.runtime.getURL('options.html') + '?setkey=' + key, 'active' : true });
            alreadyDetektedLicenseKey = key;
        }
    }
}

function _addLicenseKeyToSyncStorage(keyObj) {
    chrome.storage.sync.get({'licenseKeys': []}, function getKeys(syncDataObj) {
        var keysArray = syncDataObj['licenseKeys'];
        var keysArray_ = keysArray.filter(function(obj) { return obj.serial != keyObj.serial});
        keysArray_.push(keyObj);

        chrome.storage.sync.set({'licenseKeys': keysArray_});
    });
}

function adapter_proceedLicenseKeysFromSyncStorage(syncDataObj) {
    proceedLicenseKeysFromSyncStorage(syncDataObj['licenseKeys']);
}

async function proceedLicenseKeysFromSyncStorage(licensekeys) {
    if(!licensekeys) return;



    checkAndUpdateLicenseStatusInAllViews();
}


let previousSyncState = null;

function getSyncState() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(null, (items) => {
      if (chrome.runtime.lastError) {
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

