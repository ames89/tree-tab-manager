"use strict";

var globalContext = typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : {});
globalContext.DEBUG_CWILORESTORE_ENABLED = true;
globalContext.DEBUG_CWILORESTORE_LAST_WIN_CREATE_TIME = 0;
globalContext.logCwilorestore = function(msg) {
    if (!globalContext.DEBUG_CWILORESTORE_ENABLED) {
        return function(){};
    }
    var now = Date.now();
    var elapsed = globalContext.DEBUG_CWILORESTORE_LAST_WIN_CREATE_TIME ? (now - globalContext.DEBUG_CWILORESTORE_LAST_WIN_CREATE_TIME) : 0;
    if (msg === "requestNewAlifeWindowForNode") {
        globalContext.DEBUG_CWILORESTORE_LAST_WIN_CREATE_TIME = now;
        elapsed = 0;
    }
    return console.log.bind(console, "DEBUG_CWILORESTORE [" + elapsed + "ms]: " + msg);
};

function debugPrintHierarchy(rootNodeOrTree) {
    if (!rootNodeOrTree) {
        console.log("debugPrintHierarchy: Node or tree is empty");
        return;
    }
    function getNodeTypeShortName(node) {
        if (node instanceof NodeTabActive) return "ActiveTab";
        if (node instanceof NodeTabSaved) return "SavedTab";
        if (node instanceof NodeWindowActive) return "ActiveWin";
        if (node instanceof NodeGroup) return "Group";
        if (node instanceof NodeWindowSaved) return "SavedWin";
        if (typeof NodeNote !== 'undefined' && node instanceof NodeNote) return "Note";
        if (typeof NodeSeparatorLine !== 'undefined' && node instanceof NodeSeparatorLine) return "Separator";
        
        if (node.type) return node.type;
        return node.constructor ? node.constructor.name : "UnknownNode";
    }
    function getNodeTitle(node) {
        if (node.marks && node.marks.customTitle) {
            return node.marks.customTitle;
        }
        if (node.chromeTabObj && node.chromeTabObj.title) {
            return node.chromeTabObj.title;
        }
        if (node.chromeWindowObj && node.chromeWindowObj.title) {
            return node.chromeWindowObj.title;
        }
        if (node.persistentData && node.persistentData.title) {
            return node.persistentData.title;
        }
        if (node.chromeTabObj && node.chromeTabObj.note) {
            return node.chromeTabObj.note;
        }
        return node.title || "";
    }
    function getShortenedNodeUrl(node) {
        var url = "";
        if (node.getHref) {
            url = node.getHref();
        } else if (node.chromeTabObj && node.chromeTabObj.url) {
            url = node.chromeTabObj.url;
        }
        if (!url) return "";
        if (url.length <= 23) return url;
        
        return url.substring(0, 10) + "..." + url.substring(url.length - 10);
    }
    function printNode(node, depth) {
        var typeStr = getNodeTypeShortName(node);
        var titleStr = getNodeTitle(node);
        var urlStr = getShortenedNodeUrl(node);
        var indent = "  ".repeat(depth);
        var line = "[" + typeStr + "]";
        
        if (titleStr) {
            line += " \"" + titleStr + "\"";
        }
        if (urlStr) {
            line += " (" + urlStr + ")";
        }
        console.log(indent + line);
        if (node.subnodes && node.subnodes.length > 0) {
            node.subnodes.forEach(function(subnode) {
                printNode(subnode, depth + 1);
            });
        }
    }
    var startNode = rootNodeOrTree.currentSession_rootNode || rootNodeOrTree;
    if (Array.isArray(startNode)) {
        startNode.forEach(function(node) {
            printNode(node, 0);
        });
    } else {
        printNode(startNode, 0);
    }
}

function isArraysEqual(arr1, arr2) {
    return arr1.every((v,i) => v === arr2[i]) && arr1.length === arr2.length;
}

var nextIdForBackgroudViewCommunication = 1;

function getDisplayWorkAreaBounds(callback) {
    chrome.system.display.getInfo((displays) => {
        let primaryDisplayWorkArea;
        let anyDisplayWorkArea;
        displays.forEach((display) => {
            if(display.isPrimary) primaryDisplayWorkArea = display.workArea;
            anyDisplayWorkArea = display.workArea;   
        });
        if(!primaryDisplayWorkArea) primaryDisplayWorkArea = anyDisplayWorkArea;

        callback(primaryDisplayWorkArea);
    });
}

function moveTabsToNewWindow(windowId, startIndex, continueProcessing ) {
    chrome.windows.get(windowId, { populate: true }, function(chromeWindowObj) {
        if (chrome.runtime.lastError) {
            console.error("Error retrieving window " + windowId + ":", chrome.runtime.lastError.message);
            return;
        }

        if (!chromeWindowObj || !chromeWindowObj.tabs) {
            console.error("Error: Window retrieved, but tabs array is missing");
            return;
        }

        var tabs = chromeWindowObj.tabs;
        
        var tabsToMove = tabs.slice(startIndex);
        
        var tabIds = tabsToMove.map( tab => tab.id ).filter( id => id !== undefined && id !== null );

        if (tabIds.length === 0) {
            console.log("No tabs to move.");
            return;
        }

        var firstTabId = tabIds[0];
        var remainingTabIds = tabIds.slice(1);

        chrome.windows.create({ tabId: firstTabId }, function(newWindow) {
            if (chrome.runtime.lastError) {
                console.error("Error creating window:", chrome.runtime.lastError.message);
                return;
            }

            if (remainingTabIds.length > 0) {
                chrome.tabs.move(remainingTabIds, { windowId: newWindow.id, index: -1 }, function(movedTabs) {
                    if (chrome.runtime.lastError) 
                        {console.error("Error moving remaining tabs:", chrome.runtime.lastError.message);}
                    else
                        {console.log("Tabs successfully moved to the new window:", newWindow.id);}

                    continueProcessing(newWindow);
                });
            } else {
                console.log("Window successfully created with a single tab:", newWindow.id);
                continueProcessing(newWindow);
            }
        });
    });
}

function removeWindowAndAllActiveTabs(windowNode, targetContainerNode) {
    if (!windowNode) return;
    var activeTabs = [];
    windowNode.forEachOwnActiveTab(function(tabNode) {
        activeTabs.push(tabNode);
    });
    activeTabs.forEach(function(tabNode) {
        if (tabNode.parent) {
            tabNode.removeSelfAndPromoteSubnodesInPlace();
            
            if (targetContainerNode) {
                targetContainerNode.insertSubnode(-1, tabNode);
            }
        }
    });
    if (windowNode.parent) {
        windowNode.removeSelfAndPromoteSubnodesInPlace();
    }
}


function isNewTab(chromeTabObj) {
    return chromeTabObj.url == 'chrome://newtab/' || chromeTabObj.url.indexOf("sourceid=chrome-instant") > 0;
}

function isPropertiesEqual(obj1, obj2, propertiesList) {
    for(var i = 0; i < propertiesList.length; i++)
        {if(obj1[propertiesList[i]] !== obj2[propertiesList[i]]) return false;}
    return true;
}

function i2s36(v) {
    return v.toString(36);
}

function s2i36(v) {
    return parseInt(v,36);
}

function addToCollectionUnderS36Key(collectionsDict, collectionName, intKey, content) {
    if(!collectionsDict[collectionName]) collectionsDict[collectionName] = {};
    collectionsDict[collectionName][ i2s36(intKey) ] = content;
}

function oneLevelObjectClone(o) {
  var r = {};
  for (var i in o) {
      r[i] = o[i];
  }

  return r;
}

function findById(array, id) {
    if(!array) return null;

    for(var i = 0; i < array.length; i++)
        {if(array[i]['id'] === id) return array[i];}

    return null;
}


function last(array) {
    return array[array.length - 1];
}

var CDID_SDID_SEPARATOR = '#';
var CDID_SUBNODESLIST_SEPARATOR = '@';
var CDIDSDID_SUBNODESBASEMODIFICATIONS_SEPARATOR = '#';

var OPS_SEPARATOR = '|';
var NEW_DIDS_SEPARATOR = '/';
var SUBNODES_DIDS_SEPARATOR = '&';
var OPS_COMPONENTS_SEPARATOR = '=';



function SybnodesChangesMonitor_isChangesToBase(curSubnodesDids, baseSubnodesArray) {
    if(curSubnodesDids.length != baseSubnodesArray.length) return true;

    for(var i = 0; i < curSubnodesDids.length; i++ ) if(curSubnodesDids[i] != baseSubnodesArray[i]) return true;

    return false;
}

function SybnodesChangesMonitor_serializeCurSubnodes(curSubnodesDids, baseSubnodesArray) {
    var lastFoundDidInBasePos = -1;

    var diff = [];

    for(var curCursor = 0; curCursor < curSubnodesDids.length; curCursor++ ) {
        var si = baseSubnodesArray.indexOf(curSubnodesDids[curCursor], lastFoundDidInBasePos+1);
        if(si < 0) {
            diff.push(curSubnodesDids[curCursor]);
        } else {
            if(lastFoundDidInBasePos+1 === si) {
                var last_op = last(diff);
                if(last_op && last_op[0] === '*' ) {
                    var op = diff.pop();
                    var n = s2i36(op.split('*')[1]);
                    if(isNaN(n)) n = 1;
                    diff.push('*' + i2s36(++n) );
                } else {
                    diff.push('*');
                }
            } else {
                n = si - (lastFoundDidInBasePos+1);
                if(n === 1)
                    {diff.push('-');}
                else
                    {diff.push('-' + i2s36(n));}
            }


            lastFoundDidInBasePos = si;
        }
    }

    return diff.join(OPS_SEPARATOR);
}

function SybnodesChangesMonitor_restoreSubnodesList(baseSubnodesArray, changes_str) {
    var diff =  changes_str.split(OPS_SEPARATOR);

    var baseCursor = 0;

    var r_restoredSubnodes = [];

    for(var i = 0; i < diff.length; i++ ) {
        var op = diff[i];

        if(op[0] === '*') {
            var n = s2i36(op.split('*')[1]);
            if(isNaN(n)) n = 1;
            while(n-- > 0) r_restoredSubnodes.push(baseSubnodesArray[baseCursor++]);
        } else if(op[0] === '-') {
            n = s2i36(op.split('-')[1]);
            if(isNaN(n)) n = 1;
            baseCursor += n;
            r_restoredSubnodes.push(baseSubnodesArray[baseCursor++]);
        } else {
            r_restoredSubnodes.push(op);
        }
    }

   return r_restoredSubnodes;
};
function getBaseSubnodesArray(baseKnot ) {
    return baseKnot.split(CDID_SUBNODESLIST_SEPARATOR)[1].split(SUBNODES_DIDS_SEPARATOR);
}


function testSubnodesChangesAlgorithm() {
    var did = 10000;
    var subnodes = [];

    for(var i = 0; i < 400; i++) subnodes.push(i2s36(did++));

    var subnodes_old = subnodes.slice(0);
    var sdidKnot = 'ffff' + CDID_SUBNODESLIST_SEPARATOR + subnodes_old.join(SUBNODES_DIDS_SEPARATOR);


    console.log('##############################################################################');
    console.log('INIT subnodes:', subnodes.join(SUBNODES_DIDS_SEPARATOR));
    function ins(i) {
        subnodes.splice(i, 0, i2s36(did++));


        serializedDifference = SybnodesChangesMonitor_serializeCurSubnodes(subnodes.slice(0), getBaseSubnodesArray(sdidKnot));
        console.log('+('+i+') new_subnodes:', subnodes.join(SUBNODES_DIDS_SEPARATOR),
                    '\tops:', serializedDifference,
                    '\trestored:', SybnodesChangesMonitor_restoreSubnodesList(subnodes_old, serializedDifference).join(SUBNODES_DIDS_SEPARATOR));
    }

    function del(i) {
        subnodes.splice(i, 1);


        serializedDifference = SybnodesChangesMonitor_serializeCurSubnodes(subnodes.slice(0), getBaseSubnodesArray(sdidKnot));
        console.log('-('+i+') new_subnodes:', subnodes.join(SUBNODES_DIDS_SEPARATOR),
                    '\tops:', serializedDifference,
                    '\trestored:', SybnodesChangesMonitor_restoreSubnodesList(subnodes_old, serializedDifference).join(SUBNODES_DIDS_SEPARATOR));
    }

    function replace(i) {
        del(i);
        ins(i);
    }

    function ins_at_end() {
        ins(subnodes.length);
    }

    function replace_at_end() {
        replace(subnodes.length);
    }

    function getRandomInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    for(i = 0; i <= 100; i++) {
        var op = Math.random();
        var ins_i = getRandomInt(0, subnodes.length);
        var del_i = getRandomInt(0, subnodes.length-1);
        if(op < 0.2)         ins_at_end();
        else if(op < 0.3)    replace_at_end();
        else if (op < 0.6)   replace(del_i);
        else if (op < 0.69)  ins(ins_i);
        else if (op < 1)     del(del_i)
    }

    var subnodes_new = subnodes.slice(0);

    console.log('subnodes_old len:', subnodes_old.length, "serialized length:", subnodes_old.join(SUBNODES_DIDS_SEPARATOR).length );
    console.log('subnodes_new len:', subnodes_new.length, "serialized length:", subnodes_new.join(SUBNODES_DIDS_SEPARATOR).length );

    var serializedDifference = SybnodesChangesMonitor_serializeCurSubnodes(subnodes_new, getBaseSubnodesArray(sdidKnot));
    console.log('serializedDifference len:',JSON.stringify(serializedDifference).length);
    console.log('serializedDifference:', serializedDifference);
    var restoredSubnodes = SybnodesChangesMonitor_restoreSubnodesList(subnodes_old, serializedDifference);

    console.log('COMPARE:',restoredSubnodes.toString() === subnodes_new.toString());
    console.log('old      array:',subnodes_old.toString());
    console.log('new      array:',subnodes_new.toString());
    console.log('retored  array:',restoredSubnodes.toString());
}


function findNodeById(nodesarray, id) {
    return findNode(nodesarray, function(node){return node.id === id} );
}

function findNode(nodesarray, condition) {
    for( var i = 0; i < nodesarray.length; i++)
        {if( condition(nodesarray[i]) )
            {return nodesarray[i];}}

    for( i = 0; i < nodesarray.length; i++)
    {
        if(nodesarray[i].subnodes.length > 0) {
            var node = findNode(nodesarray[i].subnodes, condition);
            if (node) return node;
        }
    }

    return null;
}

function findNodeByIdMVC(nodesarray, idMVC) {
    for( var i = 0; i < nodesarray.length; i++)
        {if( nodesarray[i].idMVC == idMVC )
            {return nodesarray[i];}}

    for( i = 0; i < nodesarray.length; i++)
    {
        if(nodesarray[i].subnodes.length > 0) {
            var node = findNodeByIdMVC(nodesarray[i].subnodes, idMVC);
            if (node) return node;
        }
    }

    return null;
}

function removeNodesFromTree(nodes) {
    nodes.forEach(function(node) {
        if (node.parent) {
            node.removeSelfAndPromoteSubnodesInPlace();
        }
    });
}

function getSavedTabIndexInWindow(targetSavedTabNode) {
    var windowNode = targetSavedTabNode.findFirstSavedOrOpenTabsOrganizerInPathToRoot();
    if (!windowNode) {
        console.warn("Could not find parent window node for the given tab");
        return -1;
    }

    var savedTabNodes = [];
    windowNode.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node) {
        if (node instanceof NodeTabSaved) {
            savedTabNodes.push(node);
        }
        return false;
    });

    return savedTabNodes.indexOf(targetSavedTabNode);
}

async function queryChromeTabsAndResolveRestoredTabsInHierarchy(windowNode, activeNodeTabsIndexesOnLastClose, targetActiveTabHierarchyIndex, userClickedNode) {
    const windowId = windowNode.chromeWindowObj.id;

    try {
        const chromeTabs = await chrome.tabs.query({ windowId });

        var savedTabNodes = [];
        windowNode.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node) {
            if (node instanceof NodeTabSaved) {
                savedTabNodes.push(node);
            }
            return false;
        });

        var returnedClickedNode = userClickedNode;

        for (var i = 0; i < chromeTabs.length; i++) {
            var chromeTabObj = chromeTabs[i];
            
            var indexInSaved = (i < activeNodeTabsIndexesOnLastClose.length) ? activeNodeTabsIndexesOnLastClose[i] : undefined;
            var savedTabNode = (indexInSaved !== undefined) ? savedTabNodes[indexInSaved] : undefined;

            if (savedTabNode) {
                if (savedTabNode.getHref() === chromeTabObj.url) {
                    var activeTabNode = new NodeTabActive(chromeTabObj);
                    savedTabNode.replaceSelfInTreeBy_mergeSubnodesAndMarks(activeTabNode);
                    
                    if (savedTabNode === userClickedNode) {
                        returnedClickedNode = activeTabNode;
                    }
                } else {
                    var parentNode = savedTabNode.parent;
                    if (parentNode) {
                        var insertIndex = parentNode.subnodes.indexOf(savedTabNode);
                        var activeTabNode = new NodeTabActive(chromeTabObj);
                        parentNode.insertSubnode(insertIndex, activeTabNode);
                    }
                }
            } else {
                var activeTabNode = new NodeTabActive(chromeTabObj);
                windowNode.insertSubnode(-1, activeTabNode);
            }
        }


        var allTabNodes = [];
        windowNode.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node) {
            if (node instanceof NodeTabBase) {
                allTabNodes.push(node);
            }
            return false;
        });

        if (targetActiveTabHierarchyIndex !== undefined && targetActiveTabHierarchyIndex !== null) {
            var targetTabNode = allTabNodes[targetActiveTabHierarchyIndex];
            if (targetTabNode && targetTabNode.chromeTabObj && targetTabNode.chromeTabObj.id) {
                await chrome.tabs.update(targetTabNode.chromeTabObj.id, { active: true });
            } else {
                console.warn("Target tab node not found or not active at index:", targetActiveTabHierarchyIndex);
            }
        }

        return returnedClickedNode;

    } catch (error) {
        console.error("Error in queryChromeTabsAndResolveRestoredTabsInHierarchy:", error.stack || error);
        return userClickedNode;
    }
}

function extentToTreeModel(tree, treePersistenceManager, viewsCommunicationInterface)
{
    var rootNode = tree[0];
    rootNode.treeModel = tree;

    tree.viewsCommunicationInterface = viewsCommunicationInterface;

    tree.currentSession_rootNode = rootNode;

    tree.persistenceManager = treePersistenceManager;
    tree.persistenceManager.registerTree(tree);

    tree.saveNowOnViewClose = function() {
        this.persistenceManager.saveNow();
    };

    tree.hierarchyUpdated = function() {
        this.persistenceManager.treeUpdated();
    };

    tree.findActiveWindow = function(windowId) {
        return findNodeById(this, NodeTypesEnum.WINDOW + windowId );
    };

    tree.findActiveTab = function(tabId) {
        return findNodeById(this, NodeTypesEnum.TAB + tabId );
    };

    tree.findNodeByIdMVC = function(idMVC) {
        return findNodeByIdMVC(this, idMVC);
    }


    tree.getAllCollapsedNodes = function() {
        var r = [];
        forEachNodeInTree_noChangesInTree(this, function(node) { if(node.colapsed) r.push(node); });
        return r;
    };

    tree.getListOfAllActiveWindowNodes = function () {
        var r = [];
        forEachNodeInTree_noChangesInTree(this, function(node) { if(node.type === NodeTypesEnum.WINDOW) r.push(node); });
        return r;
    };

    tree.findSavedWindowByActiveUrls = function(urlsArray) {
        var foundNode = null;
        
        forEachNodeInTree_noChangesInTree(this, function(node) {
            if (foundNode) return;
            
            if (node instanceof NodeWindowSaved) {
                var activeUrls = node.getAllActiveUrlsOnLastClose();
                if (isArraysEqual(activeUrls, urlsArray)) {
                    foundNode = node;
                }
            }
        });

        return foundNode;
    };

    tree.setActiveTabInWindow = function(tabId, windowId) {
        var windowNode = this.findActiveWindow(windowId);

        if(!windowNode) {
            console.log("ERROR NOW SSTIW", tabId, windowId);
        }

        if(windowNode) windowNode.setActiveTab(tabId);
    };

    tree.setFocusedWindow = function (windowId, scrollToView) {

        var lastFocusedWindowNodeModel = this.findActiveWindow( this.lastFocusedWindowId );
        if(lastFocusedWindowNodeModel) lastFocusedWindowNodeModel.setChromeWindowObjFocused(false);

        var nowFocusedWindowNodeModel = this.findActiveWindow( windowId );
        if(nowFocusedWindowNodeModel)
        {
            if(scrollToView) nowFocusedWindowNodeModel.requestScrollNodeToViewInAutoscrolledViews(this.viewsCommunicationInterface);
            nowFocusedWindowNodeModel.setChromeWindowObjFocused(true);
        }
        else
        {
            console.error("ERROR NOW SFW", windowId);
        }

        this.lastFocusedWindowId = windowId;
    };

    function ensureAndPrepareTabsOrganizerForActiveTabsMove(dropTarget, dropedHierarchy, isCopyDrop) {
        var r = dropTarget;
        if(    !isCopyDrop
            && dropedHierarchy.isNotCoveredByWindowActiveTabsPresentInHierarchy() )
        {
            var tabsOrganizer = dropTarget.container.findFirstSavedOrOpenTabsOrganizerInPathToRoot();

            if( !tabsOrganizer ) {
                tabsOrganizer = new NodeWindowSaved();

                dropTarget.container.insertSubnode(dropTarget.position, tabsOrganizer);
                r = {'container':tabsOrganizer, 'position':-1};
            }

            if( tabsOrganizer.isRelatedChromeWindowAlive )
                {tabsOrganizer._f_isWhantRequestTabsMove = true;}
            else
                {tabsOrganizer._f_isWhantRequestNewWindowCreation = true;}
        }

        return r;
    };

    tree.moveHierarchy_byIdMVC = function(dropTarget, hierarchyToMoveIdMVC) {
        this.moveCopyHierarchy(dropTarget, this.findNodeByIdMVC(hierarchyToMoveIdMVC), false, null);
    };

    tree.moveCopyHierarchy = function(dropTarget, dropedNodeModel, isCopyDrop, port ) {

 dropTarget.container = this.findNodeByIdMVC( dropTarget.containerIdMVC );
        
        function isSameNodeOrPresentInPathToRoot(dropTargetContainerIdMVC, dropedNodeModelIdMVC) {
            for(var testnode = this.findNodeByIdMVC(dropTargetContainerIdMVC); testnode; testnode = testnode.parentNode )
                {if(testnode.id === dropedNodeModelIdMVC) return true;}
            return false;
        }

        if(dropedNodeModel.idMVC == dropTarget.container.idMVC || dropTarget.container.isSupliedNodePresentInPathToRoot(dropedNodeModel)) {
            if(console) console.error("Attempt of performing recursive drop", dropTarget, dropedNodeModel);
            return; 
        } 

        dropTarget = ensureAndPrepareTabsOrganizerForActiveTabsMove(dropTarget, dropedNodeModel, isCopyDrop);

        var _this = this;
        (function doRecursiveDrop_(dropTarget, dropedNodeModel, isCopyDrop) {
            var newTarget = (function nodeDropMethodCall( dropTarget, dropedNodeModel, isCopyDrop ) {
                                var clonedNodeModel = isCopyDrop ? dropedNodeModel.cloneForCopyInActiveTree_withoutSubnodes() : dropedNodeModel.copyConstructor_withoutSubnodes();
                                clonedNodeModel.previousIdMVC = dropedNodeModel.idMVC;
                                return { 'container':dropTarget.container.insertCopyAsSubnode_MoveCursor(dropTarget.position, clonedNodeModel, dropedNodeModel, !isCopyDrop),
                                         'position':-1};
                            }) ( dropTarget, dropedNodeModel, isCopyDrop );

            dropedNodeModel.subnodes.forEach( function(nodeModel) { doRecursiveDrop_(newTarget, nodeModel, isCopyDrop) });
        })(dropTarget, dropedNodeModel, isCopyDrop);

        if(!isCopyDrop) dropedNodeModel.removeOwnTreeFromParent();

        var affectedHierarchy = dropTarget.container.findFirstSavedOrOpenTabsOrganizerInPathToRoot();
        if(!affectedHierarchy) affectedHierarchy = dropTarget.container;

        this.executeWaitedChromeOperations([affectedHierarchy]);


        if(dropedNodeModel.performAfterDropActionForDragedModelHierarchy) dropedNodeModel.performAfterDropActionForDragedModelHierarchy(port);

    };

    tree.executeWaitedChromeOperations = ActiveTree_executeWaitedChromeOperations;





    tree.makeTransferableRepresentation_UriList = function(hierarchy) {




        var r = [];

        (function doRecursiveUrilise_(nodeModel) {
            if( nodeModel.isLink )
                {r.push( nodeModel.getHref() );}

            if(nodeModel.subnodes.length > 0) {
                for(var i = 0; i < nodeModel.subnodes.length; i++)
                    {doRecursiveUrilise_(nodeModel.subnodes[i]);}
            }
        })(hierarchy);

        return r[0] ? r[0] : '';
    };

    tree.makeTransferableRepresentation_Html = function(hierarchy) {
        var r = "";
        (function doRecursiveHtmlise_(nodeModel) {

            if( nodeModel.isLink )
                {r += '<li><a href="'+nodeModel.getHref()+'">'+nodeModel.getNodeText()+'</a></li>';}
            else
                {r += '<li>'+nodeModel.getNodeText()+'</li>';}


            if(nodeModel.subnodes.length > 0) {
                r += '<ul>';

                for(var i = 0; i < nodeModel.subnodes.length; i++)
                    {doRecursiveHtmlise_(nodeModel.subnodes[i]);}

                r += '</ul>';
            }
        })(hierarchy);

        return r;
    };

    tree.makeTransferableRepresentation_TextMultiline = function(hierarchy) {
        var r = "";
        var indent = "";
        var ONE_LEVEL_INDENT = "    ";
        (function doRecursiveTxtlise_(nodeModel) {

            if( nodeModel.isLink )
                {r += indent + nodeModel.getNodeText()+' ('+nodeModel.getHref()+')';}
            else
                {r += indent + nodeModel.getNodeText();}

            r += '\n';

            if(nodeModel.subnodes.length > 0) {
                indent += ONE_LEVEL_INDENT;

                for(var i = 0; i < nodeModel.subnodes.length; i++)
                    {doRecursiveTxtlise_(nodeModel.subnodes[i]);}

                indent = indent.slice(0, -ONE_LEVEL_INDENT.length);
            }
        })(hierarchy);

        return r;
    };

    tree.makeTransferableRepresentation_TabsOutlinerInterchangeFormat = function(hierarchy) {
        return JSON.stringify(this.serializeHierarchyAsJSO(hierarchy, true ));
    };

    tree.createHierarchyFromTabsOutlinerInterchangeFormat = function(data) {
        return restoreHierarchyFromJSO(JSON.parse(data));
    };

    tree.serializeHierarchyAsJSO = function(hierarchy, serializeOpenNodesAsSaved) {
        var r = {};
        (function doRecursiveSerialize_(nodeModel, container) {
            container['n']     = (serializeOpenNodesAsSaved ? nodeModel.cloneForCopyInActiveTree_withoutSubnodes() : nodeModel).serialize();

            if(nodeModel.subnodes.length > 0) {
                container['s'] = [];

                for(var i = 0; i < nodeModel.subnodes.length; i++) {
                    container['s'][i] = {};
                    doRecursiveSerialize_(nodeModel.subnodes[i], container['s'][i]);
                }
            }
        })(hierarchy || this.currentSession_rootNode, r);

        return r;
    };

    tree.serializeAsOperationsLog = function() {
        var rOperations = [];
        var rootNode = this.currentSession_rootNode;
        (function doRecursiveSerializeAsOp_(nodeModel, pathToNode) {
            if(pathToNode.length === 0)
                {rOperations.push( { 'type' : DbOperations.OperationsEnum.NODE_NEWROOT
                                  , 'node' : nodeModel.serialize()                     } );}
            else
                {rOperations.push( [ DbOperations.OperationsEnum.NODE_INSERT,  nodeModel.serialize(), pathToNode ] );}

            for(var i = 0; i < nodeModel.subnodes.length; i++) {
                var subnode       = nodeModel.subnodes[i];
                var pathToSubnode =  pathToNode.concat(i);
                doRecursiveSerializeAsOp_(subnode, pathToSubnode);
            }

        })(rootNode, rootNode.getPathToRoot());

        rOperations.push( { 'type' : DbOperations.OperationsEnum.EOF
                          , 'time' : Date.now()  } );

        return rOperations;
    };

    tree.assignDIds_beforeDiffSerialize = function() {
        forEachNodeInTree_noChangesInTree(this, function(node) {
            if(node.dId)  return;

            node.dId = tree.currentSession_rootNode.getNextDid_andAdvance();

            if(!node.cdId) node.cdId = tree.currentSession_rootNode.getNextDid_andAdvance();

            if(!node.sdId && node.subnodes.length > 0) {
                node.sdId = node.dId;
                node.sdIdKnot = null;
            }
            if(node.sdId && node.subnodes.length > 0 && node.subnodes.length <= 1) {
                node.sdId = node.dId;
                node.sdIdKnot = null;
            }
            if(node.sdId && node.subnodes.length == 0) {
                node.sdId = 0;
                node.sdIdKnot = null;
            }

        });
    };

    tree.renumerateDidsOnCollision  = function(startingDId, newDidForStartingDId, maxFoundDid ) {

        var d = newDidForStartingDId - startingDId;

        this.currentSession_rootNode.advanceNextDidToValue(maxFoundDid + d + 1);

        forEachNodeInTree_noChangesInTree(this, function(node) {
            if(node.dId  >= startingDId) node.dId  += d;
            if(node.cdId >= startingDId) node.cdId += d;
            if(node.sdId >= startingDId) {
                node.sdId = node.dId;
                node.sdIdKnot = null;
            }



        });
    };

    tree.serializeTheDifference = function(startingDId) {
        var differenceAccumulator = {};

        this.assignDIds_beforeDiffSerialize();

        forEachNodeInTree_noChangesInTree(this, function(node) {
            if(node.dId >= startingDId) node.serializeForDiff(startingDId, differenceAccumulator);
        });

        differenceAccumulator['r'] = i2s36(this.currentSession_rootNode.dId);

        return differenceAccumulator
    };

    const NEW_WINDOW_AND_TO_POPUP_MARGIN = 5;

    tree.initialNewWindowPosition = {
        left: 1 + 400 + NEW_WINDOW_AND_TO_POPUP_MARGIN,
        top: 1,
        width: 800,
        height: 700,
    };
    tree.newWindowPositionDisplacement = {
        left:0,
        top:0
    };
    tree.nextWinDisplacement = {'x':34, 'y':34};

    tree.calculateAndMoveNextWindowPosition = function(tabsOutliner_chromeWindowObj) {

        var current_initialNewWindowPosition_left = (tabsOutliner_chromeWindowObj.left + tabsOutliner_chromeWindowObj.width) + NEW_WINDOW_AND_TO_POPUP_MARGIN;

        if(this.initialNewWindowPosition.left != current_initialNewWindowPosition_left)
        {
            this.initialNewWindowPosition.left = current_initialNewWindowPosition_left;
            this.newWindowPositionDisplacement.top = this.newWindowPositionDisplacement.left = 0;
        }

        var r  =  { left:this.initialNewWindowPosition.left + this.newWindowPositionDisplacement.left
                  , top:this.initialNewWindowPosition.top + this.newWindowPositionDisplacement.top
                  , width:this.initialNewWindowPosition.width
                  , height:this.initialNewWindowPosition.height
                  };

        this.updateDisplacementForNextWindow(current_initialNewWindowPosition_left);

        return r;
    };

    tree.updateDisplacementForNextWindow = function() {
        this.newWindowPositionDisplacement.left +=  this.nextWinDisplacement.x;
        this.newWindowPositionDisplacement.top  +=  this.nextWinDisplacement.y;

        getDisplayWorkAreaBounds( (primaryDisplayWorkArea) => {
            if( (this.initialNewWindowPosition.top  + this.newWindowPositionDisplacement.top)  > (primaryDisplayWorkArea.height - 300) )
                {this.newWindowPositionDisplacement.top = 0;}

            if( (this.initialNewWindowPosition.left + this.newWindowPositionDisplacement.left) > (primaryDisplayWorkArea.width  - 300) )
                {this.newWindowPositionDisplacement.left = 0;}
        });
    };
    tree.requestNewAlifeTabForNode = function(tabsOrganizer, waitedTabNode) {
        var _this_activetree = this;

        var createProperties =  { windowId : tabsOrganizer.chromeWindowObj.id
                                , index    : 999
                                , url      : waitedTabNode.getHref()
                                , active   : waitedTabNode.chromeTabObj.active
                                , pinned   : waitedTabNode.chromeTabObj.pinned
                                };

        preventScrollToViewInNextOnFocusChangeForWinId(createProperties.windowId);
        chrome.tabs.create(createProperties, function restoreSavedTabCreationDone(newTab_chromeTabObj) {
                logCwilorestore("restoreSavedTabCreationDone")(newTab_chromeTabObj);
                _this_activetree.replaceTabInWindowByNewlyCreatedRequestedTab_orAttachWaitTab(tabsOrganizer, waitedTabNode, newTab_chromeTabObj);

                tabsOrganizer._f_isWhantRequestTabsMove = true;
                _this_activetree.executeWaitedChromeOperations([tabsOrganizer]);
        } );
    };

    tree.requestNewAlifeWindowForNode = function(waitedWindowNode) {
        logCwilorestore("requestNewAlifeWindowForNode")(waitedWindowNode);
        var _this_activetree = this;

        var creationWaitTab = waitedWindowNode.findTabWithActiveRequestForCreation();
        if(creationWaitTab)
            {creationWaitTab._f_isWhantRequestNewTabCreation = false;}

        var moveWaitTab = null;

        chrome.windows.getLastFocused( {'populate':false}, function(ourTabsoutlinerWindow_chromeWindowObj) {

            var newWinCoordinates = _this_activetree.calculateAndMoveNextWindowPosition(ourTabsoutlinerWindow_chromeWindowObj);
            var createProperties = { 'type'    : 'normal'
                                   , 'left'    : newWinCoordinates.left
                                   , 'top'     : newWinCoordinates.top
                                   , 'width'   : newWinCoordinates.width
                                   , 'height'  : newWinCoordinates.height
                                   , 'focused' : false
                                   };

            if(true) waitedWindowNode.fillCreatePropertiesByPositionAndSize(createProperties);

            if(creationWaitTab) createProperties.url = creationWaitTab.getHref();

            if(moveWaitTab) createProperties.tabId = moveWaitTab.chromeTabObj.id;

   
            chrome_windows_create_boundsSafe(createProperties, restoreSavedWinCreationDone);                        
            
            async function restoreSavedWinCreationDone(newWindow_chromeWindowObj ) {
                logCwilorestore("restoreSavedWinCreationDone")(newWindow_chromeWindowObj);

                preventScrollToViewInNextOnFocusChangeForWinId(newWindow_chromeWindowObj?.id)

                if(!newWindow_chromeWindowObj || chrome.runtime.lastError) {
                    console.error("Error chrome.windows.create", chrome.runtime.lastError, createProperties, newWindow_chromeWindowObj);

                    if(!newWindow_chromeWindowObj && !isCreatePropertiesZeroed(createProperties)) {
                        createProperties.height = 0; createProperties.width = 0; createProperties.top = 0; createProperties.left = 0;
                        console.warn("Retry window creation with zeroed bounds", createProperties);
                        chrome.windows.create(createProperties, restoreSavedWinCreationDone); 
                        return;
                    }
                }

                _this_activetree.fromChrome_onWindowCreated(newWindow_chromeWindowObj);
                newWindow_chromeWindowObj.tabs.forEach( (chromeTabObj) => _this_activetree.fromChrome_onTabCreated(chromeTabObj) );

                var newlyCreated_chromeTabObj =  newWindow_chromeWindowObj.tabs[0]; 

                var nodeWithOurAlifeWindow = _this_activetree.findActiveWindow(newWindow_chromeWindowObj.id);
                if(!nodeWithOurAlifeWindow){
                    console.error("ERROR requestNewWindowForWaitedWindowNode done callback cannot find related chromeWindowObj in tree");
                    return;
                }


                const activeNodeTabsIdexesInRequesterOnLastClose = waitedWindowNode.activeNodeTabsIdexesOnLastWinClose();
                const activeUrlsInRequesterOnLastClose = waitedWindowNode.getAllActiveUrlsOnLastClose();

                var newWinNode = waitedWindowNode.replaceSelfInTreeBy_mergeSubnodesAndMarks( nodeWithOurAlifeWindow );
                if(creationWaitTab)
                {
                    _this_activetree.replaceTabInWindowByNewlyCreatedRequestedTab_orAttachWaitTab(newWinNode, creationWaitTab, newlyCreated_chromeTabObj);
                }
                else if(moveWaitTab)
                {
                }
                else if(waitedWindowNode._f_isWindowScheduledToActivationWithoutAnyTabs)
                {
                }
                else
                {

                    var newlyCreatedEmptyTabNode = newWinNode.findAlifeTabInOwnTabsById(newlyCreated_chromeTabObj.id);
                    if(newlyCreatedEmptyTabNode.subnodes.length === 0 ) newlyCreatedEmptyTabNode.removeOwnTreeFromParent();
                    newlyCreatedEmptyTabNode.supressUnexpectedIdErrorOnChromeRemovedEvent();

                    newWinNode.deleteEmptyTabIdAfterAnyMoveTabOrCreateTabSucceded = newlyCreated_chromeTabObj.id;
                }

                await chrome.windows.update(ourTabsoutlinerWindow_chromeWindowObj.id, {'focused':true}); 

                    
                async function checkForAndRepairIfNeededContinueWhereILeftOffCase(newWinNode, continueToExecuteWaitedChromeOperations) {
                    var userClickedNode = null;

                    const activeTabs = [];
                    newWinNode.forEachOwnActiveTab((activeTabNode) => activeTabs.push(activeTabNode));

                    console.log(`🔵 Xxxxxxxxxx tabs.length:${newWindow_chromeWindowObj.tabs.length} activeTabsNum:${activeTabs.length}`);

                    const isContinueWhereILeftOffAddedSomeTabs = (activeTabs.length > 1);
                    if(isContinueWhereILeftOffAddedSomeTabs) {
                        console.log(`Continue Where I Left Off option is in effect`);

                        let unexpectedChromeTabs = activeTabs.slice(1);

                        const unexpectedChromeTabsUrls = unexpectedChromeTabs.map(activeTab => activeTab.getHref());

                        console.log(`🔵 Xxxxxxxxxx activeUrlsInRequesterOnLastClose:${activeUrlsInRequesterOnLastClose}`);
                        console.log(`🔵 Xxxxxxxxxx unexpectedChromeTabsUrls:${unexpectedChromeTabsUrls}`);

                        const isLastClosedWindowSameAsWeRestoreNow = isArraysEqual(activeUrlsInRequesterOnLastClose, unexpectedChromeTabsUrls);
                        let lastClosedTabsOrganizerThatWasRestored = null;
                        if(isLastClosedWindowSameAsWeRestoreNow) {
                            console.log(`CWILO spawned tabs belong to the window hierarchy we are trying to restore`);
                            let clickedTabIndexInWindow = -1;
                            var requestedTabNode = newWinNode.findAlifeTabInOwnTabsById(newlyCreated_chromeTabObj.id);
                            if (requestedTabNode) {
                                requestedTabNode.supressUnexpectedIdErrorOnChromeRemovedEvent();
                                userClickedNode = requestedTabNode.replaceSelfInTreeBy_mergeSubnodesAndMarks(new NodeTabSaved(requestedTabNode.chromeTabObj));
                                clickedTabIndexInWindow = getSavedTabIndexInWindow(userClickedNode);
                            }
                            
                            chrome.tabs.remove(newlyCreated_chromeTabObj.id);       
                            
                            removeNodesFromTree(unexpectedChromeTabs);

                            userClickedNode = await queryChromeTabsAndResolveRestoredTabsInHierarchy(newWinNode, activeNodeTabsIdexesInRequesterOnLastClose, clickedTabIndexInWindow, userClickedNode);

                            if (userClickedNode && !(userClickedNode instanceof NodeTabActive)) {
                                if (userClickedNode.chromeTabObj) userClickedNode.chromeTabObj.active = true;
                                userClickedNode._f_isWhantRequestNewTabCreation = true;
                            }    
                            
                            continueToExecuteWaitedChromeOperations();
                        } else {
                            moveTabsToNewWindow(newWinNode.chromeWindowObj.id, 1, function(newlyCreatedWindowObj) {
                                preventScrollToViewInNextOnFocusChangeForWinId(newlyCreatedWindowObj.id);

                                if(lastClosedTabsOrganizerThatWasRestored = _this_activetree.findSavedWindowByActiveUrls(unexpectedChromeTabsUrls)) {
                                    console.log(`CWILO spawned tabs belong to some some other window hierarchy present in the tree, not the one we are trying to restore`);


                                                                 
                                    let newlyCreatedNodeWithMovedTabs = _this_activetree.findActiveWindow(newlyCreatedWindowObj.id);
                                    removeWindowAndAllActiveTabs(newlyCreatedNodeWithMovedTabs);

                                    let lastClosedRestoredTabsOrganizer = lastClosedTabsOrganizerThatWasRestored.replaceSelfInTreeBy_mergeSubnodesAndMarks(new NodeWindowActive(newlyCreatedWindowObj));

                                    queryChromeTabsAndResolveRestoredTabsInHierarchy(lastClosedRestoredTabsOrganizer, lastClosedTabsOrganizerThatWasRestored.activeNodeTabsIdexesOnLastWinClose());


                                } else {
                                    console.log('STRANGE: Additional tabs added during window creation, no related previous last closed window found in the tree - move all this tabs to a new window');

                                }


                                setTimeout(function() {
                                    preventScrollToViewInNextOnFocusChangeForWinId(newWindow_chromeWindowObj.id);
                                    chrome.windows.update(newWindow_chromeWindowObj.id, {'focused':true}, function(chromeWinObj) { 
                                        chrome.windows.update(ourTabsoutlinerWindow_chromeWindowObj.id, {'focused':true});
                                    });
                                }, 105 );

                                continueToExecuteWaitedChromeOperations();

                            });
                        }
                    } else {
                        continueToExecuteWaitedChromeOperations();
                    }
                }

                checkForAndRepairIfNeededContinueWhereILeftOffCase(newWinNode, function continueToExecuteWaitedChromeOperations(){

                    nodeWithOurAlifeWindow._f_isWhantRequestTabsMove = true;
                    _this_activetree.executeWaitedChromeOperations([nodeWithOurAlifeWindow]);
                });
 
            }

            function chrome_windows_create_boundsSafe(createProperties, restoreSavedWinCreationDone) {
                chrome.system.display.getInfo((displays) => {
                    checkAndFixBounds(createProperties, displays);

                    chrome_windows_create(createProperties, restoreSavedWinCreationDone);
                });                
            }

            function chrome_windows_create(createProperties, restoreSavedWinCreationDone) {
                try {
                    chrome.windows.create(createProperties, restoreSavedWinCreationDone); 
                } catch (e) {
                    console.error(e);
                    if(!isCreatePropertiesZeroed(createProperties)) {
                        createProperties.height = 0; createProperties.width = 0; createProperties.top = 0; createProperties.left = 0;
                        console.warn("Retry window creation with zeroed bounds", createProperties);
                        chrome.windows.create(createProperties, restoreSavedWinCreationDone);    
                    }
                }
            }            

            function getDisplayOfTheUpLeftVisibleCornerOfCreateProperties(displays, createProperties) {

                if (!displays || displays.length === 0) return null;

                let bestDisplay = displays[0];
                let minVisibleTop = Infinity;
                let minVisibleLeft = Infinity;

                const winLeft = createProperties.left;
                const winTop = createProperties.top;
                const winRight = winLeft + createProperties.width;
                const winBottom = winTop + createProperties.height;

                let hasIntersection = false;

                for (let i = 0; i < displays.length; i++) {
                    const display = displays[i];
                    
                    const area = display.workArea || display.bounds; 
                    if (!area) continue;

                    const dispLeft = area.left;
                    const dispTop = area.top;
                    const dispRight = dispLeft + area.width;
                    const dispBottom = dispTop + area.height;

                    const intersectLeft = Math.max(winLeft, dispLeft);
                    const intersectTop = Math.max(winTop, dispTop);
                    const intersectRight = Math.min(winRight, dispRight);
                    const intersectBottom = Math.min(winBottom, dispBottom);

                    if (intersectLeft < intersectRight && intersectTop < intersectBottom) {
                        hasIntersection = true;

                        if (intersectTop < minVisibleTop || (intersectTop === minVisibleTop && intersectLeft < minVisibleLeft)) {
                            minVisibleTop = intersectTop;
                            minVisibleLeft = intersectLeft;
                            bestDisplay = display;
                        }
                    }
                }

                return bestDisplay;
            }                

            function isCreatePropertiesZeroed(createProperties) {
                return createProperties.height === 0 && createProperties.width === 0 && createProperties.top === 0 && createProperties.left === 0;
            }

            function checkAndFixBounds(createProperties, displays) {
                const display = getDisplayOfTheUpLeftVisibleCornerOfCreateProperties(displays, createProperties);
                let visibleArea = display.workArea;

                const isMaximizedOrFullscreen = 
                    createProperties.state === 'maximized' || 
                    createProperties.state === 'fullscreen';

                if (isMaximizedOrFullscreen) {
                    createProperties.left = visibleArea.left;
                    createProperties.top = visibleArea.top;
                    
                    delete createProperties.width;
                    delete createProperties.height;
                    
                    return; 
                }

                createProperties.width = Math.max(100, createProperties.width || 800);
                createProperties.height = Math.max(100, createProperties.height || 600);
                
                if (createProperties.left === undefined) createProperties.left = visibleArea.left;
                if (createProperties.top === undefined) createProperties.top = visibleArea.top;

                createProperties.width = Math.min(createProperties.width, visibleArea.width);
                createProperties.height = Math.min(createProperties.height, visibleArea.height);

                let minVisibleWidth = createProperties.width * 0.75;
                let minVisibleHeight = createProperties.height * 0.75;

                let visibleAreaBoundX = visibleArea.left + visibleArea.width;
                let visibleAreaBoundY = visibleArea.top + visibleArea.height;

                if (createProperties.left + minVisibleWidth > visibleAreaBoundX) {
                    createProperties.left = visibleAreaBoundX - minVisibleWidth;
                }
                if (createProperties.top + minVisibleHeight > visibleAreaBoundY) {
                    createProperties.top = visibleAreaBoundY - minVisibleHeight;
                }

                let minLeft = visibleArea.left - (createProperties.width - minVisibleWidth);
                if (createProperties.left < minLeft) {
                    createProperties.left = minLeft;
                }

                let minTop = visibleArea.top - (createProperties.height - minVisibleHeight);
                if (createProperties.top < minTop) {
                    createProperties.top = minTop;
                }

                function numberToInteger(num) {
                    if (!num && num !== 0) return 0;
                    return Math.floor(num);
                }

                createProperties.height = numberToInteger(createProperties.height);
                createProperties.width  = numberToInteger(createProperties.width);
                createProperties.top    = numberToInteger(createProperties.top);
                createProperties.left   = numberToInteger(createProperties.left);
            }      
        });
    };

    tree.findActiveWindowIdForTabId = function(tabId) {
        var activeTab = this.findActiveTab(tabId);
        var tabsOrganizer = activeTab && activeTab.findFirstSavedOrOpenTabsOrganizerInPathToRoot(tabId-1 );
        return tabsOrganizer && tabsOrganizer.chromeWindowObj && tabsOrganizer.chromeWindowObj.id;
    };

    tree.createNodeNote = function(text) {
        return new NodeNote({'note': text == undefined ? "#" : text})
    };

    tree.createNodeSeparator = function() {
        return new NodeSeparatorLine();
    };

    tree.createNodeGroup = function() {
        return new NodeGroup();
    };

    tree.gdoc_       = function(){ return new ActionLinkModelBase(function() { return new NodeTabSaved({'url':"https://docs.google.com/document/create", 'title':'Untitled document'}) }, function(node, port) { node.setCustomColor('#4986E7', '#3460AA'); node.onNodeDblClicked(tree, port) }) };
    tree.note_       = function(){ return new ActionLinkModelBase(function() { return new NodeNote()                                                                             }, function(node, port) { node.onNodeDblClicked(tree, port) }) };
    tree.openwin_    = function(){ return new ActionLinkModelBase(function() { return new NodeWindowSaved()                                                                      }, function(node, port) { node.onNodeDblClicked(tree, port) }) };
    tree.savedwin_   = function(){ return new ActionLinkModelBase(function() { return new NodeWindowSaved()                                                                      }, function(node, port, data) { if(data) node.setCustomTitle(data.title) }) };
    tree.group_      = function(){ return new ActionLinkModelBase(function() { return new NodeGroup()                                                                            }, function(node, port, data) { if(data) node.setCustomTitle(data.title) }) };
    tree.separator_  = function(){ return new ActionLinkModelBase(function() { return new NodeSeparatorLine()                                                                    }, function(node, port, data) { if(data) node.setSeparatorStyleFromText(data.title) }) };

    tree.link_       = function(){ return new ActionLinkModelBase(function(data) { return new NodeTabSaved( {'url' :data.url, 'title':data.title} ) }) };
    tree.textline_   = function(){ return new ActionLinkModelBase(function(data) { return new NodeNote(     {'note':data.title                  } ) }) };



    tree.onTabIdReplaced = function(lastKnownActiveTabId, newTabId) {
        var tabNodeToReplace = this.findActiveTab( lastKnownActiveTabId );
        if(!tabNodeToReplace) {
            console.error("ERROR !! NOT UZT");
            return null;
        }

        var newChromeTabObj = tabNodeToReplace.chromeTabObj;
        newChromeTabObj['id'] = newTabId;
        return tabNodeToReplace.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeTabActive(newChromeTabObj) );
    };

    tree.replaceTabInWindowByNewlyCreatedRequestedTab_orAttachWaitTab = function(windowNode, nodeToReplace, newlyCreated_chromeTabObj) {
        var newlyCreatedTabNode = windowNode.findAlifeTabInOwnTabsById(newlyCreated_chromeTabObj.id);

        if(newlyCreatedTabNode) {
            nodeToReplace.replaceSelfInTreeBy_mergeSubnodesAndMarks( newlyCreatedTabNode );
        } else {
            nodeToReplace.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeTabActive(newlyCreated_chromeTabObj) );
        }
    };

    tree.onActiveTabRemoved = function(tabId, isWindowClosingInfo, doNotReportNoIdError) {
        var tabNode = this.findActiveTab(tabId);
        if(!tabNode){
            if(!doNotReportNoIdError && isRemovedTabIdUnexpected(tabId))
                {console.error("Error - removeTabNodeFromTree called with unexisted in tree tabid:", tabId);}
            return;
        }

        var closedWindowNode;
        if(isWindowClosingInfo && isWindowClosingInfo['isWindowClosing']) {

            closedWindowNode = this.findActiveWindow(isWindowClosingInfo['windowId']);
            if(!closedWindowNode){
                if(!doNotReportNoIdError && isRemovedWindowIdUnexpected(isWindowClosingInfo['windowId']))
                    {console.error("Error - removeTabNodeFromTree called with unexisted in tree windowId during windowClose:", isWindowClosingInfo['windowId']);}
            }
        }

        tabNode.onAlifeTabClosedByChrome_removeSelfAndPromoteSubnodesInPlace_orConvertToSavedIfMarksOrTextNodesPresent(closedWindowNode);
    };

    tree.onActiveWindowRemoved = function(windowId, doNotReportNoIdError) {
        var winNode = this.findActiveWindow(windowId);
        if(!winNode) {
            if(!doNotReportNoIdError && isRemovedWindowIdUnexpected(windowId))
                {console.error("Error - obtain fromChrome_onWindowRemoved for unexisted in tree winid:", windowId);}
            return;
        }

        winNode.onAlifeWindowClosedByChrome_removeSelfAndPromoteSubnodesInPlace_orConvertToSavedIfMarksOrTextNodesPresent();
    };

    tree.fromChrome_onTabCreated = function(chromeTabObj) {
        var nodeModelForAffectedWindow = this.findActiveWindow(chromeTabObj.windowId);
        if(!nodeModelForAffectedWindow) console.error("ERROR############# onTabCreated # Cannot find window in tree with windowId: "+ chromeTabObj.windowId, chromeTabObj);

        if(nodeModelForAffectedWindow.findAlifeTabInOwnTabsById(chromeTabObj.id)) return;

        return nodeModelForAffectedWindow.fromChrome_onTabCreated(chromeTabObj, true);
    };

    tree.fromChrome_onWindowCreated = function(chromeWindowObj) {
        if(this.findActiveWindow(chromeWindowObj.id)) return;


        this[0].insertAsLastSubnode( new NodeWindowActive(chromeWindowObj) );


    };


    return tree;
}

var NodeModelBase = Class.extend({
    init:function(type, titleBackgroundCssClass){
        var nowTime = Date.now();

        this.idMVC = 'idmvc'+nextIdForBackgroudViewCommunication++;
        this.previousIdMVC;

        this.resetStructureDids();

        this.titleCssClass = type;
        this.titleBackgroundCssClass = titleBackgroundCssClass ? titleBackgroundCssClass : "defaultFrame";

        this.type = type;
        this.colapsed = false;
        this.marks = {
            relicons:[]
        };

        this.created = nowTime;
        this.lastmod = nowTime;

        this.parent = null;
        this.subnodes = [];


        this.isLink = false;

        this.isProtectedFromGoneOnCloseCache = false;

        this.hoveringMenuActions = {};
        this.hoveringMenuActions[hoveringMenuDeleteAction.id] = hoveringMenuDeleteAction;
        this.hoveringMenuActions[hoveringMenuSetCursorAction.id] = hoveringMenuSetCursorAction;

    },

    isSubnodesPresent:function() {
        return this.subnodes.length > 0;
    },

    updateSubnodesInfoForViewAfterChangesInSubnodes:function(parentUpdateData) {
    },

    resetStructureDids:function() {
        this.dId = 0;
        this.cdId = 0;
        this.sdId = 0;
        this.sdIdKnot = null;
    },

    isAnOpenTab:function() {
        return false;
    },

    isAnOpenWindow:function() {
        return false;
    },

    isSavedOrOpenTabsOrganizer:function(forTabsInChromeWindowId) {
        return false;
    },

    getHoveringMenuActions:function() {
        var r = this.hoveringMenuActions;

        if(this.colapsed && !this.hoveringMenuActions[hoveringMenuCloseAction.id]){
            var stat = this.countSubnodesStatsBlockData();
            if(stat['activeTabsCount'] > 0) {
                r = oneLevelObjectClone(this.hoveringMenuActions);
                r[hoveringMenuCloseAction.id] = hoveringMenuCloseAction;
            }
        }

        return r;
    },

    notifyTreeModelAboutUpdate_invalidateDids:function(isNodeContentUpdated_falseIfOnlyTheStructure) {
        var treeModel = this.getTreeModelFromRoot_invalidateDids(isNodeContentUpdated_falseIfOnlyTheStructure);
        if(treeModel) treeModel.hierarchyUpdated();

        return treeModel;
    },



    notifyObservers:function() {
        var treeModel = this.getTreeModelFromRoot();
        if(!treeModel) return;

        treeModel.viewsCommunicationInterface.notifyObserversInViews(this.idMVC, arguments);
    },

    notifyObservers_alsoUpdateCollapsedParents:function() {
        var treeModel = this.getTreeModelFromRoot();
        if(!treeModel) return;

        treeModel.viewsCommunicationInterface.notifyObserversInViews_alsoUpdateCollapsedParents(this.idMVC, arguments, this.calculateParentsUpdatesData());
    },


    notifyObservers_onNodeUpdated :function() {
        var treeModel = this.getTreeModelFromRoot();
        if(!treeModel) return;

        treeModel.viewsCommunicationInterface.notifyObserversInViews_onNodeUpdated(this.idMVC, new NodeModelMVCDataTransferObject(this));
    },


    notifyAllCollapsedInPathToRoot:function(observerName) {

        for(var testednode = this.parent; testednode; testednode = testednode.parent)
            {if( testednode.colapsed ) testednode.notifyObservers(observerName);}
    },


    requestScrollNodeToViewInAutoscrolledViews:function(viewsCommunicationInterface) {
        var nodeToScroll = this.getFirstCollapsedNodeInPathFromRootOrThisIfNotHiden();

        viewsCommunicationInterface.viewRequestScrollNodeToViewInAutoscrolledViews(nodeToScroll.idMVC);

    },

    setCollapsing:function(newCollapsingState) {
        if(newCollapsingState === this.colapsed) return;
        if(this.subnodes.length == 0) newCollapsingState = false;


        this.colapsed = newCollapsingState;

        this.notifyObservers("fromModel_onSubnodesCollapsingStatusChanged", new NodeModelMVCDataTransferObject(this));
        var treeModel = this.notifyTreeModelAboutUpdate_invalidateDids(true);
    },

    getCustomTitle:function() {
        return null;
    },


    getMarksClone:function() {
        var r_marks = oneLevelObjectClone(this.marks);
        r_marks.relicons = this.marks.relicons.slice(0);

        return r_marks;
    },

    setNewMarksObject_notifyObserversAndPersitenceManager:function(immutableMarksObject_MustNotBeChangedInFuture) {
        this.marks = immutableMarksObject_MustNotBeChangedInFuture;

        this.calculateIsProtectedFromGoneOnClose();

        if(this.parent) {
            this.notifyObservers_onNodeUpdated();
            this.notifyTreeModelAboutUpdate_invalidateDids(true);
        }
    },

    setCustomColor:function(colorStringActive, colorStringSaved) {
        var new_marks = this.getMarksClone();

        new_marks.customColorActive = colorStringActive;
        new_marks.customColorSaved  = colorStringSaved;

        this.setNewMarksObject_notifyObserversAndPersitenceManager(new_marks);
    },

    setCursorHereOrToFirstCollapsedParent:function(port, doNotScrollView) {
        var targetNode = this.getFirstCollapsedNodeInPathFromRootOrThisIfNotHiden();

        port.postMessage({command:"msg2view_setCursorHere", targetNodeIdMVC:targetNode.idMVC, doNotScrollView});
    },

    removeCursorStyles:function(ICursorOwner) {
        this.notifyObservers("fromModel_removeCursorStyles", ICursorOwner);
    },


    removeSubTree:function(nodeToDelete) {
        let nextCursorHolderInCaseCursoredElementsAffected = nodeToDelete.findNextSibling_ifAbsent_anyParentsNextSibling();
        if(!nextCursorHolderInCaseCursoredElementsAffected)
            {nextCursorHolderInCaseCursoredElementsAffected = nodeToDelete.findNodeOnPrevRow();}


        let allNodesIdMVCsOfDeletedHierarchy = this.removeSubTree_rawNoObserversNotify(nodeToDelete);
        this.notifyTreeModelAboutUpdate_invalidateDids(false);



        this.calculateIsProtectedFromGoneOnClose();

        this.notifyObservers_alsoUpdateCollapsedParents(
            "fromModel_onSubTreeDeleted",
            nodeToDelete.idMVC,
 this.subnodes.length === 0,
 allNodesIdMVCsOfDeletedHierarchy,
            nextCursorHolderInCaseCursoredElementsAffected.idMVC
        );


        return nodeToDelete;
    },
   
    removeSelfAndPromoteSubnodesInPlace:function() {

        let nextCursorHolderInCaseCursoredElementsAffected = this.findNodeOnNextRow(false) ?? this.findNodeOnPrevRow();



        var parent = this.parent;
        var deletedNodeIdMVC = this.idMVC;
        var insertPosition = parent.subnodes.indexOf(this);
        var subnodesFromDeleteHierachy = this.subnodes.slice(0);
        let allNodesIdMVCsOfDeletedHierarchy = parent.removeSubTree_rawNoObserversNotify(this);

        subnodesFromDeleteHierachy.forEach( function(node) {

            node.parent = null;
            parent.rawInsertSubnodeNoObserversNotify(insertPosition++, node);

        });

        this.notifyTreeModelAboutUpdate_invalidateDids(false);
        this.calculateIsProtectedFromGoneOnClose();

        parent.notifyObservers_alsoUpdateCollapsedParents(
            "fromModel_onRemoveSubnodeAndPromoteItsSubnodessInPlace", 
            deletedNodeIdMVC,
 parent.subnodes.length === 0,
 allNodesIdMVCsOfDeletedHierarchy,
            nextCursorHolderInCaseCursoredElementsAffected.idMVC
        );


        return this;
    },    

    calculateParentsUpdatesData:function() {

        let r = {};

        for(let nodeModel = this; nodeModel; nodeModel = nodeModel.parent)
            {r[nodeModel.idMVC] = {
                isSubnodesPresent           : nodeModel.subnodes.length > 0,
                isCollapsed                 : nodeModel.colapsed,
                subnodesStatBlock           : nodeModel.colapsed ? nodeModel.countSubnodesStatsBlockData() : null,
                isProtectedFromGoneOnClose  : nodeModel.isProtectedFromGoneOnClose(),

                titleCssClass           : nodeModel.titleCssClass,
                titleBackgroundCssClass : nodeModel.titleBackgroundCssClass,
                _isSelectedTab          : nodeModel.isSelectedTab(),
                _isFocusedWindow        : nodeModel.isFocusedWindow(),
                _getNodeContentCssClass : nodeModel.getNodeContentCssClass(),
            };}

        return r;
    },

    removeSubTree_rawNoObserversNotify:function(nodeToDelete) {
        var nodeToDeleteIndex = this.subnodes.indexOf(nodeToDelete);
        if(nodeToDeleteIndex < 0) throw "Error deleteSubnode() cannot find specified nodeToDelete in subnodes list";
        var removedElement = this.subnodes.splice( nodeToDeleteIndex, 1)[0];

        removedElement.parent = null;

        let allNodesIdMVCsOfDeletedHierarchy = [];

        forEachNodeInTree_noChangesInTree( [removedElement],  function clearObserver_collectDeletedIdMVCs(nodeModel) {
            allNodesIdMVCsOfDeletedHierarchy.push(nodeModel.idMVC);
        } );

        return allNodesIdMVCsOfDeletedHierarchy;
    },

    removeOwnTreeFromParent:function() {
        if(!this.parent) {
            if(console)console.error("Trying to delete node without parent, (it's ok and expected during paste hierarchy) ");
            return;
        }

        return this.parent.removeSubTree(this);
    },

    insertSubnode:function(subnodeIndex, newNode, isInsertedDuringDeserializeFromDb) {

        let [newNodeIndex, isStartNewList] = this.rawInsertSubnodeNoObserversNotify(subnodeIndex, newNode);

        this.calculateIsProtectedFromGoneOnClose();

        if(!isInsertedDuringDeserializeFromDb) {

            this.notifyObservers_alsoUpdateCollapsedParents("fromModel_onSubnodeInserted",
                new NodeModelMVCDataTransferObject(newNode),
                newNodeIndex,
                newNodeIndex === (this.subnodes.length-1),
                isStartNewList);


            this.notifyTreeModelAboutUpdate_invalidateDids(false);
        }

        return newNode;
    },

    rawInsertSubnodeNoObserversNotify:function(subnodeIndex, newNode) {
        if(!newNode){ console.error("ERROR - node.rawInsertSubnodeNoObserversNotify called without newNode"); return null; }

        var newNodeIndex = (subnodeIndex === -1) || (subnodeIndex > this.subnodes.length) ? this.subnodes.length : subnodeIndex;

        var isStartNewList = this.subnodes.length === 0;

        forEachNodeInTree_noChangesInTree([newNode], function(nodeModel) {  nodeModel.resetStructureDids(); });

        this.subnodes.splice(newNodeIndex, 0, newNode);

        if(newNode.parent) console.error("ERROR - Parent in inserted node already present!", this, subnodeIndex, newNode);

        newNode.parent = this;

        return [newNodeIndex, isStartNewList];
    },

    insertCopyAsSubnode_MoveCursor:function(subnodeIndex, newNode, originalNode, isMoveOperation) {
        var r = this.insertSubnode(subnodeIndex, newNode, false);
        return r;
    },

    deleteHierarchy_MoveCursor:function() {
        return this.removeOwnTreeFromParent();
    },

    insertAsFirstSubnode:function(newNode) {
        return this.insertSubnode(0, newNode);
    },

    insertAsLastSubnode:function(newNode) {
        return this.insertSubnode(-1, newNode);
    },

    insertParent:function(newParentToInsertBeforeAs) {
        var targetPoint = this.getTargetPointInParent();
        var ourTree = this.removeOwnTreeFromParent();
        newParentToInsertBeforeAs.insertAsLastSubnode(ourTree);
        return targetPoint.container.insertSubnode(targetPoint.position, newParentToInsertBeforeAs);
    },

    insertAsPreviousSibling:function(newSiblingNode) {
        var insertIndex = this.parent.subnodes.indexOf(this);
        return this.parent.insertSubnode(insertIndex, newSiblingNode);
    },

    insertAsNextSibling:function(newSiblingNode) {
        var insertIndex = this.parent.subnodes.indexOf(this) + 1;
        return this.parent.insertSubnode(insertIndex, newSiblingNode);
    },

    findAllTabsOrganizersInsideHierarchy:function(searchResults) {
        for(var i = 0; i < this.subnodes.length; i++) {
            var node = this.subnodes[i];
            if(node.isSavedOrOpenTabsOrganizer()) searchResults.push(node);
            node.findAllTabsOrganizersInsideHierarchy(searchResults);
        }
    },

    findNodeOnPrevRow:function() {
        var parent = this.parent;
        if(!parent) return null;
        var ourIndex = parent.subnodes.indexOf(this);

        if(ourIndex === 0) {
            return parent;
        } 
            return parent.subnodes[ourIndex-1].findLastNodeInHierarhy();
        
    },

    findPrevSibling:function() {
        var parent = this.parent;
        if(!parent) return null;
        var ourIndex = parent.subnodes.indexOf(this);

        if(ourIndex === 0) {
            return null;
        } 
            return parent.subnodes[ourIndex-1];
        
    },

    findPrevSibling_ifAbsent_parent:function() {
        var r = this.findPrevSibling();
        if(!r)
            {return this.parent;}
        return r;
    },

    findNodeOnNextRow:function(stayInParentBounds) {
        if(!this.colapsed && this.subnodes.length > 0) {
            return this.subnodes[0];
        } 
            return this.findNextSibling_ifAbsent_anyParentsNextSibling(stayInParentBounds);
        
    },

    findNextSibling_ifAbsent_anyParentsNextSibling:function(stayInParentBounds) {
        var parent = this.parent;
        if(!parent) return null;
        var ourIndex = parent.subnodes.indexOf(this);

        if((ourIndex + 1) < parent.subnodes.length)
            {return parent.subnodes[ourIndex + 1];}
        return stayInParentBounds ? null : parent.findNextSibling_ifAbsent_anyParentsNextSibling(false);
    },

    findLastNodeInHierarhy:function() {
        if(this.subnodes.length === 0) return this;

        return this.subnodes[this.subnodes.length-1].findLastNodeInHierarhy();
    },

    replaceSelfInTreeBy_mergeSubnodesAndMarks:function(nodeWhichReplaceThis) {
        var parent = this.parent;

        if(nodeWhichReplaceThis.subnodes.length > 0 || nodeWhichReplaceThis.marks.relicons.length > 0)
        {
            console.log("WARNING - replacer have subnodes or icons, its strange");
        }

        if(nodeWhichReplaceThis.parent) nodeWhichReplaceThis.removeOwnTreeFromParent();

        var replaceIndex = parent.subnodes.indexOf(this);

        this.notifyObservers("fromModel_onBeforeReplaced_RememberCursor");

        this.removeOwnTreeFromParent();

        nodeWhichReplaceThis.mergeSubnodesAndCopyMarksFrom(this);

        var r = parent.insertSubnode(replaceIndex, nodeWhichReplaceThis);

        r.notifyObservers("fromModel_onAfterReplaced_SetCursor");

        return r;

    },

    mergeSubnodesAndCopyMarksFrom:function(source) {
        for(var i = source.subnodes.length-1; i >=  0; i--)
            {this.insertSubnode(0, source.subnodes[i].removeOwnTreeFromParent());}

        this.copyMarksAndCollapsedFrom(source);
    },

    flattenTabsHierarchy_skipTabsOrganizers : function() {
        var parent = this;
        var currentNodeModel = parent.subnodes[0];
        var nodes = [];

        while(true) {
            if(!currentNodeModel || !currentNodeModel.isSupliedNodePresentInPathToRoot(parent)) break;

            if( currentNodeModel.parent == parent || isLinkOrSeparatorOnLink(currentNodeModel) )
                {nodes.push(currentNodeModel);}

            if(currentNodeModel.isSavedOrOpenTabsOrganizer())
                {currentNodeModel = currentNodeModel.findNextSibling_ifAbsent_anyParentsNextSibling(false);}
            else
                {currentNodeModel = currentNodeModel.findNodeOnNextRow(false);}
        }

        for(var i =  nodes.length-1; i >= 0;i--) {
            var node = nodes[i];

            node.removeOwnTreeFromParent();
            parent.insertAsFirstSubnode(node);
        }

        function isLinkOrSeparatorOnLink(nodeModel) {
            return  nodeModel instanceof NodeTabBase ||
                   (nodeModel instanceof NodeSeparatorLine && nodeModel.parent instanceof NodeTabBase);
        }
    },

    liberateToLevelDownWithOwnHierarchy : function() {
        var parent = this.parent;
        this.removeOwnTreeFromParent();
        return parent.insertAsNextSibling(this);
    },


    calculateIsProtectedFromGoneOnClose:function() {

        return this.isProtectedFromGoneOnCloseCache = false;
    },

    isCustomMarksPresent:function() {
        return    this.marks.relicons.length > 0
               || this.marks.customFavicon     != undefined
               || this.marks.customTitle       != undefined
               || this.marks.customColorActive != undefined
               || this.marks.customColorSaved  != undefined;
    },

    isSomethingExeptUnmarkedActiveTabPresentInDirectSubnodes:function() {
        for(var i = 0; i < this.subnodes.length; i++) {
            var directSubnode = this.subnodes[i];
            if(directSubnode.type !== NodeTypesEnum.TAB) return true;
            if(directSubnode.isCustomMarksPresent())     return true;
        }

        return false;
    },

    cloneForCopyInActiveTree_withoutSubnodes:function() {
        return this.copyConstructor_withoutSubnodes();
    },


    getIcon:function() {
        return null;
    },

    getIconForHtmlExport:function() {
        return null;
    },

    getNodeContentCssClass:function() {
        return null;
    },

    getNodeTextCustomStyle:function() {
        if(this.type === NodeTypesEnum.TAB || this.type === NodeTypesEnum.WINDOW)
            {return this.marks.customColorActive ? "color:"+this.marks.customColorActive : null;}
        return this.marks.customColorSaved  ? "color:"+this.marks.customColorSaved : null;
    },

    getNodeText:function(isForEditPromt) {
        console.error("ERROR getNodeText is not overriden", this);
        return "";
    },

    getTooltipText:function() {
        return "";
    },

    getHref:function() {
        return "";
    },

    isProtectedFromGoneOnClose:function() {
        return this.isProtectedFromGoneOnCloseCache;
    },

    isSelectedTab:function() {
        return false;
    },

    isFocusedWindow:function() {
        return false;
    },

    countSubnodesStatsBlockData:function() {
        return this.countSubnodes({'nodesCount':0, 'activeWinsCount':0, 'activeTabsCount':0});
    },

    countSelf:function(statData) {
        statData['nodesCount'] = statData['nodesCount'] ? statData['nodesCount']+1 : 1;
    },

    countSubnodes:function(statData) {
        for(var i = 0; i < this.subnodes.length; i++) {
            this.subnodes[i].countSelf(statData);
            this.subnodes[i].countSubnodes(statData);
        }
        return statData;
    },

    copyConstructor_withoutSubnodes:function() {
        console.error("ERROR NodeModelBase::copyConstructor_withoutSubnodes() was not overriden");
        return null;
    },

    copyMarksAndCollapsedFrom:function(sourceNode) {

        this.colapsed = sourceNode.colapsed;

        var new_marks = sourceNode.getMarksClone();
        new_marks.relicons = new_marks.relicons.concat(this.marks.relicons);
        if(!new_marks.customTitle)   new_marks.customTitle   = this.marks.customTitle;
        if(!new_marks.customFavicon) new_marks.customFavicon = this.marks.customFavicon;
        this.setNewMarksObject_notifyObserversAndPersitenceManager(new_marks);

        return this;
    },

    deserializeMarksAndCollapsed:function(serializedNodeData) {
        this.colapsed       = !!(serializedNodeData['colapsed']);

        if(serializedNodeData['marks']) {
            this.marks          = oneLevelObjectClone(serializedNodeData['marks']);
            this.marks.relicons = serializedNodeData['marks']['relicons'].slice(0);
        } else {
            this.marks          = {};
            this.marks.relicons = [];
        }

        if(this.marks['U']) {
            this.marks.customColorActive = this.marks['U'];
            delete this.marks['U'];
        }
        if(this.marks['V']) {
            this.marks.customColorSaved = this.marks['V'];
            delete this.marks['V'];
        }
        if(this.marks['J']) {
            this.marks.customTitle = this.marks['J'];
            delete this.marks['J'];
        }
        if(this.marks['u']) {
            this.marks.customFavicon = this.marks['u'];
            delete this.marks['u'];
        }
        if(this.marks['W']) {
            this.marks.customTitle = this.marks['W'];
            delete this.marks['W'];
        }
        if(this.marks['I']) {
            this.marks.customFavicon = this.marks['I'];
            delete this.marks['I'];
        }

        this.calculateIsProtectedFromGoneOnClose();


        return this;
    },

    serialize:function() {
        var r = {};

        if(this.dId)      r['dId']      = this.dId;
        if(this.cdId)     r['cdId']     = this.cdId;
        if(this.sdId)     r['sdId']     = this.sdId;
        if(this.sdIdKnot) r['sdIdKnot'] = this.sdIdKnot;

        if(this.type !== NodeTypesEnum.SAVEDTAB)
            {r['type'] = this.type;}

        if(Object.keys(this.marks).length > 1 || this.marks.relicons.length > 0) {
            r['marks'] = this.marks;

        }

        if(this.colapsed) r['colapsed'] = this.colapsed;

        r['data'] = this.polymorficSerializeData();

        return r;
    },

    polymorficSerializeData:function() {
        var r = null;
        if(this.persistentData) r = oneLevelObjectClone(this.persistentData);
        return r;
    },

    serializeNodeBodyContent_forDiff:function() {
        var normalserialize = this.serialize();

        var r = [ NodesTypesEnumStr2Num[ this.type ] * (this.colapsed ? -1 : 1)
                , normalserialize['data']
                ];

        if(normalserialize['marks']) r.push(normalserialize['marks']);

        return JSON.stringify(r);
    },

    serializeNodeStructureAndSubnodesChanges_forDiff:function() {
        var r = [i2s36(this.cdId)];
        if(this.sdId)
            {if(this.sdId === this.dId) {
                r[0] += CDID_SUBNODESLIST_SEPARATOR + this.serializeNodeSubnodesList_forDiff();
            } else {
                r[0] += CDID_SDID_SEPARATOR          + i2s36(this.sdId);

                var baseSubnodesList = getBaseSubnodesArray(this.sdIdKnot);
                var currentSubnodesList = this.getSubnodesDidsArray();
                if(SybnodesChangesMonitor_isChangesToBase(currentSubnodesList, baseSubnodesList)) {
                    r.push(SybnodesChangesMonitor_serializeCurSubnodes(currentSubnodesList, baseSubnodesList));
                }
            }}

        return r.join(CDIDSDID_SUBNODESBASEMODIFICATIONS_SEPARATOR);
    },

    serializeNodeSubnodesList_forDiff:function() {
        return this.getSubnodesDidsArray().join(SUBNODES_DIDS_SEPARATOR);
    },


    serializeForDiff:function(startingDId, differenceAccumulator) {
        var knot = this.serializeNodeStructureAndSubnodesChanges_forDiff();

        addToCollectionUnderS36Key(differenceAccumulator, 'k', this.dId, knot);

        if(this.sdId === this.dId)
            {this.sdIdKnot = knot;}

        if(this.sdId  >= startingDId && this.sdId !== this.dId)
            {addToCollectionUnderS36Key(differenceAccumulator, 'k', this.sdId, this.sdIdKnot);}

        if(this.cdId >= startingDId)
            {addToCollectionUnderS36Key(differenceAccumulator, 'c', this.cdId, this.serializeNodeBodyContent_forDiff());}
    },

    getSubnodesDidsArray:function() {

        var r = [];
        for(var i = 0; i < this.subnodes.length; i++) r.push( i2s36(this.subnodes[i].dId) );
        return r;
    },

    isNotCoveredByWindowActiveTabsPresentInHierarchy:function() {
        if( this.isSavedOrOpenTabsOrganizer() || this.isAnOpenWindow() ) return false;

        if( this.isAnOpenTab() )
            {return true;}

        for(var i = 0; i < this.subnodes.length; ++i)
            {if( this.subnodes[i].isNotCoveredByWindowActiveTabsPresentInHierarchy() ) return true;}

        return false;
    },

    getTreeModelFromRoot_invalidateDids:function(isCurrentNodeContentAffected) {
        if(isCurrentNodeContentAffected)
            {this.cdId = 0;}

        var testednode = this;
        testednode.dId = 0;

        while(testednode.parent) {
            testednode = testednode.parent;
            testednode.dId = 0;
        }

        return testednode.treeModel;
    },

    getTreeModelFromRoot:function() {
        var testednode = this;

        while(testednode.parent) testednode = testednode.parent;

        return testednode.treeModel;
    },


    isSupliedNodePresentInPathToRoot:function(nodeModel) {
        var testednode = this;
        while(testednode.parent) {
            testednode = testednode.parent;
            if(testednode === nodeModel) return true;
        }

        return false;
    },

    getPathToRoot:function() {
        var rPath = [];

        var testednode = this;
        while(testednode.parent) {
            rPath.push( testednode.parent.subnodes.indexOf(testednode) );
            testednode = testednode.parent;
        }

        return rPath.reverse();
    },

    isOnRootSubnodesLevel:function() {
        return this.parent && this.parent.parent == null;
    },

    findFirstSavedOrOpenTabsOrganizerInPathToRoot:function(forTabInChromeWindowId) {
        for(var testednode = this; testednode; testednode = testednode.parent)
            {if( testednode.isSavedOrOpenTabsOrganizer(forTabInChromeWindowId) )
                {return testednode;}}

        return null;
    },

    getFirstCollapsedNodeInPathFromRootOrThisIfNotHiden:function() {
        var r = this;

        for(var testednode = this.parent; testednode; testednode = testednode.parent)
            {if( testednode.colapsed )
                {r = testednode;}}

        return r;
    },

    findPathStartNodeInRoot:function() {
        for(var testednode = this; testednode.parent.parent; testednode = testednode.parent) {}

        return testednode;
    },

    getTargetPointInParent:function() {
        var container = this.parent;

        return {container, 'position':container.subnodes.indexOf(this)};
    },

    onNodeDblClicked:function(treeModel, portToViewThatRequestAction) {
    },


    performChromeRemove:function(protectFromDeleteOnChromeRemovedEvent) {
    },

    protectFromDeleteOnClose:function(storeCloseTimeOnClose) {

        this._f_convertToSavedOnClose = true;
        this._f_storeCloseTimeOnClose = storeCloseTimeOnClose;

        this.calculateIsProtectedFromGoneOnClose();
        this.notifyObservers_onNodeUpdated();
    },

    setTheWasSavedOnWinCloseFlagForAlternativeRestore:function() {
    },

    supressUnexpectedIdErrorOnChromeRemovedEvent:function() {
    },

    EOC:null
});






function forEachNodeInTree_noChangesInTree(nodes, nodeObserverFn)
{
    for(var i = 0; i < nodes.length; ++i)
    {
        var node = nodes[i];
        var originalnode_subnodes = node.subnodes;

        nodeObserverFn(node);
        if(originalnode_subnodes.length > 0)
            {forEachNodeInTree_noChangesInTree(originalnode_subnodes, nodeObserverFn);}

    }
}

function forEachNodeInTree_skipSubnodesTraversalOnFalse__noChangesInTree(nodes, nodeObserverFn)
{
    for(var i = 0; i < nodes.length; ++i)
    {
        var node = nodes[i];


        var originalnode_subnodes = node.subnodes;

        var isNeedScanSubTree = nodeObserverFn(node);
        if(isNeedScanSubTree && originalnode_subnodes.length > 0)
            {forEachNodeInTree_skipSubnodesTraversalOnFalse__noChangesInTree(originalnode_subnodes, nodeObserverFn);}
    }
}



var NodeTypesEnum = { TAB:"tab"
                    , SAVEDTAB:"savedtab"
                    , WAITINGTAB:"waitingtab"
                    , ATTACHWAITINGTAB:"attachwaitingtab"

                    , WINDOW:"win"
                    , SAVEDWINDOW:"savedwin"
                    , WAITINGWINDOW:"waitingwin"


                    , SESSION:"session"
                    , TEXTNOTE:"textnote"
                    , SEPARATORLINE:"separatorline"
                    , GROUP:"group"
                    };

var NodesTypesEnumNum2Str =  [ 'ZERO'
                             , NodeTypesEnum.SESSION
                             , NodeTypesEnum.TEXTNOTE
                             , NodeTypesEnum.SEPARATORLINE
                             , NodeTypesEnum.TAB
                             , NodeTypesEnum.SAVEDTAB
                             , NodeTypesEnum.GROUP
                             , NodeTypesEnum.WINDOW
                             , NodeTypesEnum.SAVEDWINDOW
                             , NodeTypesEnum.ATTACHWAITINGTAB
                             , NodeTypesEnum.WAITINGWINDOW
                             , NodeTypesEnum.WAITINGTAB
                             ];
var NodesTypesEnumStr2Num = (function(array) { var r = {}; for(var ijk = 0; ijk < array.length; ijk++) r[array[ijk]] = ijk; return r; })(NodesTypesEnumNum2Str);


var noFavIconUrl              = 'img/nofavicon.png';
var chromeWindowRgbFavIconUrl = 'img/chrome-window-icon-rgb.png';

function makeFaviconUrl(chromeTabObj) {

    if(!chromeTabObj.favIconUrl)
        {return noFavIconUrl;}

    if(chromeTabObj.url.indexOf("chrome") === 0)
    {
        if(chromeTabObj.url.indexOf("chrome-devtools:") === 0)
            {return chromeWindowRgbFavIconUrl;}

        if(chromeTabObj.favIconUrl.indexOf("chrome://theme/") === 0)
            {return chromeWindowRgbFavIconUrl;}

        return chromeTabObj.favIconUrl;
    }

    return chrome.extension ? faviconURL(chromeTabObj.url) : httpsTheFavicon(chromeTabObj.favIconUrl)
    

}

function faviconURL(u) {
    const url = new URL(chrome.runtime.getURL("/_favicon/"));
    url.searchParams.set("pageUrl", u);
    url.searchParams.set("size", "16");
    return url.toString();
}

function httpsTheFavicon(favIconUrl) {

    return favIconUrl;
}


function NodeTabActive_focusThisTab_withoutScrollToView() {
    focusTab(this.chromeTabObj.windowId, this.chromeTabObj.id, null, true);
}
function NodeWindowActive_focusThisWindow_withoutScrollToView() {
    focusWindow(this.chromeWindowObj.id, true)
}
function deserializeNode(serializedNodeData) {

    var r;

    var type = serializedNodeData['type'];
    if(!type) type = NodeTypesEnum.SAVEDTAB;

    var data = serializedNodeData['data'];

    switch(type)
    {
        case NodeTypesEnum.SESSION:
            r = (new            NodeSession(data));
            break;

        case NodeTypesEnum.TAB:
            r = (new          NodeTabActive(data));
            break;

        case NodeTypesEnum.SAVEDTAB:
            r = (new           NodeTabSaved(data));
            break;



        case NodeTypesEnum.WINDOW:
            r = (new       NodeWindowActive(data));
            break;

        case NodeTypesEnum.SAVEDWINDOW:
            r = (new        NodeWindowSaved(data));
            break;


        case NodeTypesEnum.SEPARATORLINE:
            r = (new     NodeSeparatorLine(data));
            break;

        case NodeTypesEnum.TEXTNOTE:
            r = (new              NodeNote(data));
            break;

        case NodeTypesEnum.GROUP:
            r = (new             NodeGroup(data));
            break;

        default:
            console.error("Imposible saved node encountered", serializedNodeData);
            return null;
    }

    r.deserializeMarksAndCollapsed(serializedNodeData);


    if(serializedNodeData['dId'])      r.dId      = serializedNodeData['dId'];
    if(serializedNodeData['cdId'])     r.cdId     = serializedNodeData['cdId'];
    if(serializedNodeData['sdId'])     r.sdId     = serializedNodeData['sdId'];
    if(serializedNodeData['sdIdKnot']) r.sdIdKnot = serializedNodeData['sdIdKnot'];

    return r;
}

function restoreHierarchyFromJSO(savedNode) {
    var restoredNode = deserializeNode(savedNode['n']);

    if(savedNode['s'])
        {for(var i = 0; i < savedNode['s'].length; i++)
            {restoredNode.insertSubnode(i, restoreHierarchyFromJSO(savedNode['s'][i]), true );}}

    return restoredNode;
}

function restoreTreeFromOperations(operations) {
    var rootNode = null;

    for(var i = 0; i < operations.length; i++) {
        var op = operations[i];

        var op_type = op['type'] ? op['type'] : op[0];
        var op_node = op['node'] ? op['node'] : op[1];
        var op_path = op['path'] ? op['path'] : op[2];

        if(op_type === DbOperations.OperationsEnum.NODE_NEWROOT)
            {rootNode = deserializeNode(op_node);}

        if(op_type === DbOperations.OperationsEnum.NODE_INSERT)
            {insertNodeByPathDuringDeserialize(rootNode, op_path, deserializeNode(op_node));}
    }

    return rootNode;
}

function insertNodeByPathDuringDeserialize(rootNode, path, newNode) {
    if(path.length < 1) console.error("ERROR insertSubnodeToPath - no path", path, this, newNode);

    var container = rootNode;

    for(var i = 0; i < path.length-1; i++) {
        container = container.subnodes[path[i]];
        if(!container) console.error("ERROR insertSubnodeToPath - unexisted path", path, this, newNode);
    }

    container.insertSubnode( path[path.length-1], newNode, true);
}


var NodeSession = NodeModelBase.extend({
    init:function(persistentData){
        this._super(NodeTypesEnum.SESSION, 'windowFrame');

        this.persistentData = persistentData || {};
        if(!this.persistentData['treeId']) this.persistentData['treeId'] = '' + (Date.now()+Math.random());
        if(!this.persistentData['nextDId']) this.persistentData['nextDId'] = 1;
        if(!this.persistentData['nonDumpedDId']) this.persistentData['nonDumpedDId'] = 1;

        this.needFaviconAndTextHelperContainer = true;

        delete this.hoveringMenuActions[hoveringMenuDeleteAction.id];
    },
    getIcon:function() {return 'img/favicon.png'},
    getNodeText:function(isForEditPromt) {return "Current Session"},
    getTooltipText:function() {return ""},

    getNextDid_andAdvance:function()     { return this.persistentData['nextDId']++ },
    getNextDid_withoutAdvance:function() { return this.persistentData['nextDId']   },
    advanceNextDidToValue:function(v)    {
        var lastPreparedToSentDId = Number(v) || 1;
        if(lastPreparedToSentDId > this.persistentData['nextDId'])
            {this.persistentData['nextDId'] = lastPreparedToSentDId;}
    },

    getTreeId:function() {return this.persistentData['treeId'] },

    copyConstructor_withoutSubnodes:function() { var r = new NodeGroup(); r.colapsed = false ; r.setCustomTitle('Tree'); return r; },

    EOC:null
});

var NodeTabBase = NodeModelBase.extend({
    init:function(chromeTabObj, nodeTypesEnumType){
        this._super(nodeTypesEnumType, 'tabFrame');

        this.chromeTabObj = chromeTabObj;
        this.isLink = true;
        this.id = nodeTypesEnumType+chromeTabObj.id;

        this.hoveringMenuActions[hoveringMenuEditTitleAction.id] = hoveringMenuEditTitleAction;
    },

    copyConstructor_withoutSubnodes:function() { console.error("ERROR NodeTabBase::copyConstructor_withoutSubnodes() was not overriden");
                                                 return (new NodeTabBase(this.chromeTabObj, this.type)).copyMarksAndCollapsedFrom(this) },

    getIcon:function() { return (this.chromeTabObj.status === "loading") ? 'img/loading.gif' : makeFaviconUrl(this.chromeTabObj); },
    getIconForHtmlExport:function() { return this.chromeTabObj.favIconUrl; },
    getNodeText:function(isForEditPromt) { return this.chromeTabObj.title;  },
    getTooltipText:function() { return "";  },
    getHref:function() { return this.chromeTabObj.url || this.chromeTabObj.pendingUrl || ""; },

    getCustomTitle:function() { return this.marks.customTitle; },

    editTitle:function(portToViewThatRequestAction) {
        var _this = this;

        portToViewThatRequestAction.postMessage({command:"msg2view_activateNodeTabEditTextPrompt", defaultText:_this.getCustomTitle() || '#', targetNodeIdMVC:this.idMVC});
    },

    setCustomTitle:function(customTitle) {
        var new_marks = this.getMarksClone();

        if(customTitle != new_marks.customTitle) {
            new_marks.customTitle = customTitle;

            this.setNewMarksObject_notifyObserversAndPersitenceManager(new_marks);
        }
    },

    isSelectedTab:function() { return this.chromeTabObj.active; },

    updateChromeTabObj:function(chromeTabObj) {



        var serializedProperties       = [ 'id', 'windowId', 'url', 'title', 'favIconUrl' ];
        var runtimeAffectingProperties = [  'openerTabId', 'index', 'highlighted', 'active', 'pinned',  'status' ];

        var isSerializedPropertiesSame = isPropertiesEqual(this.chromeTabObj, chromeTabObj,  serializedProperties);

        if( isSerializedPropertiesSame && isPropertiesEqual(this.chromeTabObj, chromeTabObj, runtimeAffectingProperties) )
            {return;}

        this.chromeTabObj = chromeTabObj;

        this.notifyObservers_onNodeUpdated();

        if(!isSerializedPropertiesSame) this.notifyTreeModelAboutUpdate_invalidateDids(true );
    },

    serializeChromeTabObjMainPropertiesOnly:function(chromeTabObj){
        var r = oneLevelObjectClone(chromeTabObj);

        if(r.status === "complete") delete r.status;
        if(!r.pinned)               delete r.pinned;
        if(!r.incognito)            delete r.incognito;

        if(!r.active)               delete r.active;

        if(!r.highlighted)          delete r.highlighted;

        delete r.selected;
        delete r.height;
        delete r.width;


        delete r.index;

        return r;
    },

    polymorficSerializeData:function() {
        var r = null;
        if(this.chromeTabObj) r = this.serializeChromeTabObjMainPropertiesOnly(this.chromeTabObj);
        return r;
    },

    setChromeTabObjActive:function(isActive) {
        if(this.chromeTabObj.active === isActive) return;

        var newChromeTabObj = oneLevelObjectClone(this.chromeTabObj);
        newChromeTabObj.active = isActive;

        this.updateChromeTabObj(newChromeTabObj);
    },

    EOC:null
});


var NodeTabSaved = NodeTabBase.extend({
    init:function(chromeTabObj) {
        this._super(chromeTabObj, NodeTypesEnum.SAVEDTAB);

        if(this.chromeTabObj) this.chromeTabObj.status = "complete";

        if(this.chromeTabObj) delete this.chromeTabObj.windowId;
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeTabSaved(this.chromeTabObj)).copyMarksAndCollapsedFrom(this) },

    ensureActivatedSavedOrAlreadyOpenTabsOrganizerIsPresentInPathToRoot:function() {
        var tabsOrganizer = this.parent.findFirstSavedOrOpenTabsOrganizerInPathToRoot();
        if(!tabsOrganizer) {
            tabsOrganizer = new NodeWindowSaved();

            var rootContactPoint = this.findPathStartNodeInRoot().insertParent(tabsOrganizer);
        }

        if( !(tabsOrganizer.isRelatedChromeWindowAlive) )
            {tabsOrganizer._f_isWhantRequestNewWindowCreation = true;}

        return tabsOrganizer;
    },

    onNodeDblClicked:function(treeModel, portToViewThatRequestAction){
        if(treeModel.executeWaitedChromeOperations )
        {
            var tabsOrganizer = this.ensureActivatedSavedOrAlreadyOpenTabsOrganizerIsPresentInPathToRoot();

            this.set_f_isWhantRequestNewTabCreation();
            this.chromeTabObj.active = true;
            treeModel.executeWaitedChromeOperations([tabsOrganizer]);
        }
        else
        {
        }
    },

    replaceSelfInTreeBy_mergeSubnodesAndMarks:function(replacer) {
        if(replacer.chromeTabObj && !replacer.chromeTabObj.title && this.chromeTabObj.title)
            {replacer.chromeTabObj.title =  this.chromeTabObj.title;}

        return this._super(replacer);
    },

    set_f_isWhantRequestNewTabCreation:function(dontRestoreIfWasSavedOnLastWinSave) {
        if(dontRestoreIfWasSavedOnLastWinSave && this.chromeTabObj['wasSavedOnLastWinSave'] === true)
            {this._f_isWhantRequestNewTabCreation = false;}
        else
            {this._f_isWhantRequestNewTabCreation = true;}
    },

    onAfterCrashRestorationDone:function() {
        delete this.chromeTabObj.id; delete this.chromeTabObj.windowId;
    },

    setTheWasSavedOnWinCloseFlagForAlternativeRestore:function() {
        if(this.chromeTabObj) this.chromeTabObj['wasSavedOnLastWinSave'] = true;
    },

    EOC:null
});

var NodeTabActive = NodeTabBase.extend({
    init:function(chromeTabObj) {
        this._super(chromeTabObj, NodeTypesEnum.TAB);

        this.hoveringMenuActions[hoveringMenuCloseAction.id] = hoveringMenuCloseAction;

        this.setTheWasSavedOnWinCloseFlagForAlternativeRestore();
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeTabActive(this.chromeTabObj)).copyMarksAndCollapsedFrom(this) },

    cloneForCopyInActiveTree_withoutSubnodes:function() { return (new NodeTabSaved(this.chromeTabObj)).copyMarksAndCollapsedFrom(this) },

    isAnOpenTab:function() { return true },

    calculateIsProtectedFromGoneOnClose: NodeActiveBase_calculateIsProtectedFromGoneOnClose,

    onNodeDblClicked: NodeTabActive_focusThisTab_withoutScrollToView,

    onAlifeTabClosedByChrome_removeSelfAndPromoteSubnodesInPlace_orConvertToSavedIfMarksOrTextNodesPresent: function(closedWindowNode) {
        if( this.calculateIsProtectedFromGoneOnClose() ||
            (closedWindowNode && closedWindowNode.isAllOpenTabsProtectedFromGoneOnWindowClose()) )
        {
            if(closedWindowNode) closedWindowNode.saveActiveUrlsOnBeforeWinClose();

            this.replaceSelfInTreeBy_mergeSubnodesAndMarks( new NodeTabSaved(this.chromeTabObj) );
        }
        else
        {
            this.removeSelfAndPromoteSubnodesInPlace();
        }
    },

    requestСhromeToMoveTab: function(targetWinId, chromeTabIndex) {
        if(debugLogChromeOperations) console.log("NodeTabActive_requestСhromeToMoveTab, chromeTabIndex:", chromeTabIndex,"targetWinId:", targetWinId, "this.chromeTabObj.id:", this.chromeTabObj.id);

        var thisTabId = this.chromeTabObj.id;

        chrome.tabs.move( thisTabId, {'windowId':targetWinId, 'index':chromeTabIndex}, function(movedChromeTabObj) {
            chrome.tabs.update(thisTabId, {}, null);
        });
    },

    countSelf:function(statData) {
        statData['nodesCount']      = statData['nodesCount']      ? statData['nodesCount']+1      : 1;
        statData['activeTabsCount'] = statData['activeTabsCount'] ? statData['activeTabsCount']+1 : 1;
    },

    updateChromeTabObjOrRequestConvertToSavedIfNotInActiveList:function(chromeActiveWindowObjectsList, listOfTabNodesThatMustBeConvertedToSaved) {
        var ourChromeWindowObjInActiveList = findById(chromeActiveWindowObjectsList, this.chromeTabObj.windowId);
        if(ourChromeWindowObjInActiveList)
            {var ourChromeTabObjInActiveList = findById(ourChromeWindowObjInActiveList.tabs, this.chromeTabObj.id);}

        if(ourChromeTabObjInActiveList && ourChromeTabObjInActiveList.url == this.chromeTabObj.url) {
            ourChromeTabObjInActiveList.isUsedByNode = true;
            ourChromeWindowObjInActiveList.haveActiveTabNodesInTree = true;
            this.updateChromeTabObj(ourChromeTabObjInActiveList);
        } else {
            listOfTabNodesThatMustBeConvertedToSaved.push(this);
        }
    },

    performChromeRemove:function (protectFromDeleteOnChromeRemovedEvent) {
        if(protectFromDeleteOnChromeRemovedEvent) this.protectFromDeleteOnClose(false);

        chrome.tabs.remove(this.chromeTabObj.id);
    },

    supressUnexpectedIdErrorOnChromeRemovedEvent:function() {
        supressUnexpectedRemovedTabIdErrorFor(this.chromeTabObj.id);
    },


    setTheWasSavedOnWinCloseFlagForAlternativeRestore:function() {
        if(this.chromeTabObj) delete this.chromeTabObj['wasSavedOnLastWinSave'];
    },

    EOC:null
});

var NodeTabSavedAfterCrash = NodeTabSaved.extend({
    init:function(chromeTabObj) {
        this._super(chromeTabObj);
        this.savedAfterCrashCssClass = true;
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeTabSavedAfterCrash(this.chromeTabObj)).copyMarksAndCollapsedFrom(this) },

    EOC:null
});



var NodeNote = NodeModelBase.extend({
    init:function(persistentData) {
        this._super(NodeTypesEnum.TEXTNOTE);

        this.persistentData = {'note':"#"};

        if(persistentData)
            {this.persistentData['note'] = persistentData['note'];}

        if(this.persistentData['note'] === undefined) this.persistentData['note'] = '';

        this.hoveringMenuActions[hoveringMenuEditTitleAction.id] = hoveringMenuEditTitleAction;
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeNote(this.persistentData)).copyMarksAndCollapsedFrom(this) },

    getNodeText:function(isForEditPromt) { return this.persistentData['note']; },

    onNodeDblClicked:function(treeModel, portToViewThatRequestAction){
        this.editTitle(portToViewThatRequestAction);
    },

    editTitle:function(portToViewThatRequestAction) {
        var _this = this;

        portToViewThatRequestAction.postMessage({command:"msg2view_activateNodeNoteEditTextPrompt", defaultText:this.getNodeText(true), targetNodeIdMVC:this.idMVC});
    },

    setNodeTitle:function(newText) {
        this.persistentData['note'] = newText;

        this.notifyObservers_onNodeUpdated();
        this.notifyTreeModelAboutUpdate_invalidateDids(true);
    },

    EOC:null
});


var NodeSeparatorLine = NodeModelBase.extend({
    init:function(persistentData) {
        this._super(NodeTypesEnum.SEPARATORLINE);

        this.persistentData = {'separatorIndx':undefined};

        if(persistentData)
            {this.persistentData['separatorIndx'] = persistentData['separatorIndx'];}

        if(this.persistentData['separatorIndx'] === undefined) this.persistentData['separatorIndx'] = 0;

        this.hoveringMenuActions[hoveringMenuEditTitleAction.id] = hoveringMenuEditTitleAction;
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeSeparatorLine(this.persistentData)).copyMarksAndCollapsedFrom(this) },

    separators:[{text:"------------------------------------------------------------------------------------------------------", css:"b"},
                {text:"==========================================================",                                             css:"a"},
                {text:"- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - ", css:"c"}],

    getNodeText:function(isForEditPromt) { return this.separators[this.persistentData['separatorIndx']].text; },
    getNodeContentCssClass:function()    { return this.separators[this.persistentData['separatorIndx']].css;  },

    onNodeDblClicked:function(treeModel, portToViewThatRequestAction){
        this.editTitle(portToViewThatRequestAction);
    },

    editTitle:function(portToViewThatRequestAction) {
        var si = this.persistentData['separatorIndx'] + 1;
        if(si >= this.separators.length) si = 0;

        this.setSeparatorStyle(si);
    },

    setSeparatorStyle:function(separatorIndx) {
        if(this.persistentData['separatorIndx'] === separatorIndx) return;

        this.persistentData['separatorIndx'] = separatorIndx;

        this.notifyObservers_onNodeUpdated();
        this.notifyTreeModelAboutUpdate_invalidateDids(true);
    },

    setSeparatorStyleFromText:function(innerHtmlTextOfExportedSeparator) {
        for(var i = 0; i < this.separators.length; i++)
            {if(this.separators[i].text == innerHtmlTextOfExportedSeparator)
                {this.setSeparatorStyle(i);}}
    },

    EOC:null
});

function posAndSizeToString(objWithPosAndSize) {
    return objWithPosAndSize['top'] + '_' + objWithPosAndSize['left'] + '_' + objWithPosAndSize['width'] + '_' + objWithPosAndSize['height'];
}

function strToPosAndSize(str, r) {
    var a =  str.split('_');
    if( !isNaN( Number(a[0]) )) r['top'] = Number(a[0]);
    if( !isNaN( Number(a[1]) )) r['left'] = Number(a[1]);
    if( !isNaN( Number(a[2]) )) r['width'] = Number(a[2]);
    if( !isNaN( Number(a[3]) )) r['height'] = Number(a[3]);
}


function copyPositionAndSize(sourceChromeWindowObj, targetChromeWindowObj) {
    if(sourceChromeWindowObj && targetChromeWindowObj) {
        if(sourceChromeWindowObj['top']) targetChromeWindowObj['top'] = sourceChromeWindowObj['top'];
        if(sourceChromeWindowObj['left']) targetChromeWindowObj['left'] = sourceChromeWindowObj['left'];
        if(sourceChromeWindowObj['width']) targetChromeWindowObj['width'] = sourceChromeWindowObj['width'];
        if(sourceChromeWindowObj['height']) targetChromeWindowObj['height'] = sourceChromeWindowObj['height'];
    }
}

var NodeWindowBase = NodeModelBase.extend({
    init:function(nodeTypesEnumType, chromeWindowObj) {
        this._super(nodeTypesEnumType, 'windowFrame');

        this.defaultFavicon = 'undefined';
        this.defaultTitle   = 'undefined';

        this.chromeWindowObj = chromeWindowObj ? oneLevelObjectClone(chromeWindowObj) : chromeWindowObj;

        if(this.chromeWindowObj && this.chromeWindowObj['rect']) strToPosAndSize(this.chromeWindowObj['rect'], this.chromeWindowObj);

        this.isRelatedChromeWindowAlive = false;

        this.id = nodeTypesEnumType + (!!chromeWindowObj && !!chromeWindowObj.id ? chromeWindowObj.id : "");
        this.needFaviconAndTextHelperContainer = true;

        this.hoveringMenuActions[hoveringMenuEditTitleAction.id] = hoveringMenuEditTitleAction;
    },

    isSavedOrOpenTabsOrganizer:function() {
        return true;
    },

    getIcon:function()     {
        var r = this.marks.customFavicon;
        if(r == undefined) r = this.defaultFavicon;
        return r;
    },

    getNodeText:function(isForEditPrompt) {
        var r = this.marks.customTitle;
        if(r == undefined) r = this.defaultTitle;
        return r;
    },

    editTitle:function(portToViewThatRequestAction) {
        var _this = this;

        portToViewThatRequestAction.postMessage({command:"msg2view_activateNodeWindowEditTextPrompt", defaultText:this.getNodeText(true), targetNodeIdMVC:this.idMVC});
    },

    setCustomTitle:function(customTitle) {
        var new_marks = this.getMarksClone();

        if(customTitle == this.defaultTitle && new_marks.customTitle != undefined) {
            delete new_marks.customTitle;
            delete new_marks.customFavicon;

            this.setNewMarksObject_notifyObserversAndPersitenceManager(new_marks);
        } else if(new_marks.customTitle != customTitle) {
            new_marks.customTitle = customTitle;
            if(this.type !== NodeTypesEnum.GROUP && this.marks.customFavicon == undefined)
                {new_marks.customFavicon = "img/chrome-window-icon-gold.png";}

            this.setNewMarksObject_notifyObserversAndPersitenceManager(new_marks);
        } else {
        }
    },

    updateChromeWindowObj:function(chromeWindowObj) {

        var serializedProperties       = [ 'id', 'type', 'incognito', 'top', 'left', 'width', 'height' ];
        var runtimeAffectingProperties = [ 'focused'  ];

        var isSerializedPropertiesSame = isPropertiesEqual( this.chromeWindowObj, chromeWindowObj, serializedProperties );

        if( isSerializedPropertiesSame && isPropertiesEqual(this.chromeWindowObj, chromeWindowObj, runtimeAffectingProperties) )
            {return;}

        this.chromeWindowObj = chromeWindowObj;

        this.notifyObservers_onNodeUpdated();

        if(!isSerializedPropertiesSame) this.notifyTreeModelAboutUpdate_invalidateDids(true);
    },

    serializeChromeWindowObjMainPropertiesOnly:function(chromeWindowObj) {
        var r = oneLevelObjectClone(chromeWindowObj);

        if(r.state === "normal") delete r.state;
        if(!r.incognito)         delete r.incognito;
        if(!r.alwaysOnTop)       delete r.alwaysOnTop;
        if(!r.focused)           delete r.focused;

        r['rect'] = posAndSizeToString(r);
        delete r['top'];
        delete r['left'];
        delete r['width'];
        delete r['height'];

        delete r.tabs;

        return r;
    },

    polymorficSerializeData:function() {
        var r = null;
        if(this.chromeWindowObj) r = this.serializeChromeWindowObjMainPropertiesOnly(this.chromeWindowObj);
        return r;
    },

    fillCreatePropertiesByPositionAndSize:function(createProperties) {
        if( this.chromeWindowObj )
            {copyPositionAndSize(this.chromeWindowObj, createProperties);}
    },

    saveActiveUrlsOnBeforeWinClose:function() {
        console.error("ERROR: saveActiveUrlsOnBeforeWinClose is not implemented in " + this.type);
    },

    activeNodeTabsIdexesOnLastWinClose:function() {
        if (!this.chromeWindowObj || !this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose']) 
            {return [];}

        return this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'];
    },

    getAllActiveUrlsOnLastClose:function() {
        var indexes = this.activeNodeTabsIdexesOnLastWinClose();
        if (!Array.isArray(indexes)) {
            return [];
        }

        var flatTabNodes = [];
        this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node) {
            if (node instanceof NodeTabBase) {
                flatTabNodes.push(node);
            }
            return false;
        });

        var urls = [];
        for (var i = 0; i < indexes.length; i++) {
            var index = indexes[i];
            if (index >= 0 && index < flatTabNodes.length) {
                var tabNode = flatTabNodes[index];
                if (tabNode) {
                    var url = tabNode.getHref();
                    if (url) {
                        urls.push(url);
                    }
                }
            }
        }
        return urls;
    },

    forEachOwnActiveTab:function(callback) {
        forEachNodeInTree_skipSubnodesTraversalOnFalse__noChangesInTree(this.subnodes, function(node) {
            if (node.isSavedOrOpenTabsOrganizer()) {
                return false;
            }
            if (node instanceof NodeTabActive) {
                callback(node);
            }
            return true;
        });
    },

    findTabWithActiveRequestForCreation:function () {
        return this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node){return !!node._f_isWhantRequestNewTabCreation; });
    },

    findTabWithActiveRequestForMove:function () {
        var _this = this;
        if(this._f_isWhantRequestTabsMove)
            {return this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node){return node.type === NodeTypesEnum.TAB && node.chromeTabObj.windowId !== _this.chromeWindowObj.id ; });}

        return null
    },

    findAlifeTabInOwnTabsById:function (tabid) {
        return this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node){return node.type === NodeTypesEnum.TAB && node.chromeTabObj.id === tabid});
    },

    findNodeInWindowSubtree_skipOnOthereWindowsSubtrees:function (isSearchedNodeDetector) {
        var r = null;
        forEachNodeInTree_skipSubnodesTraversalOnFalse__noChangesInTree( this.subnodes,
                            function(node) {
                                if(r) return false;
                                if(node.isSavedOrOpenTabsOrganizer())  return false;
                                if(isSearchedNodeDetector(node)) r = node;
                                return !r;
                           } );
        return r;
    },

    moveToTheEndOfTree:function () {
        var root = this.findPathStartNodeInRoot().parent;
        return root.insertAsLastSubnode( this.removeOwnTreeFromParent() );
    },

    EOC:null
});

var NodeWindowSaved = NodeWindowBase.extend({
    init:function(chromeWindowObj, customType) {
        if(chromeWindowObj) {
            if     (chromeWindowObj['sa']) chromeWindowObj['crashDetectedDate'] = chromeWindowObj['sa'];
            else if(chromeWindowObj['oa']) chromeWindowObj['crashDetectedDate'] = chromeWindowObj['oa'];
            else if(chromeWindowObj['la']) chromeWindowObj['crashDetectedDate'] = chromeWindowObj['la'];

            if     (chromeWindowObj['ta']) chromeWindowObj['closeDate'] = chromeWindowObj['ta'];
            else if(chromeWindowObj['pa']) chromeWindowObj['closeDate'] = chromeWindowObj['pa'];
            else if(chromeWindowObj['ma']) chromeWindowObj['closeDate'] = chromeWindowObj['ma'];
        }

        this._super( customType || NodeTypesEnum.SAVEDWINDOW, chromeWindowObj || {});

        this.defaultTitle   = "Window";
        this.defaultFavicon = "img/chrome-window-icon-gray.png";
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeWindowSaved(this.chromeWindowObj, this.type)).copyMarksAndCollapsedFrom(this) },

    getNodeText:function(isForEditPrompt) {
        var r = this._super(isForEditPrompt);

        if(!isForEditPrompt) {
            if(this.chromeWindowObj['closeDate'])
                {r += " (closed " + new Date(this.chromeWindowObj['closeDate']).toDateString() + ")";}
            if(this.chromeWindowObj['crashDetectedDate'])
                {r += " (crashed " + new Date(this.chromeWindowObj['crashDetectedDate']).toDateString() + ")";}
        }

        return r;
    },

    onNodeDblClicked:function(treeModel, portToViewThatRequestAction, isAlternativeRestore){
        if(treeModel.executeWaitedChromeOperations )
        {
            this._f_isWhantRequestNewWindowCreation = true;

            var isSomeTabsScheduledToBeCreated = false;
            this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees( function(node) {
                if(node.set_f_isWhantRequestNewTabCreation) {
                    node.set_f_isWhantRequestNewTabCreation(isAlternativeRestore);
                    isSomeTabsScheduledToBeCreated = true;
                }

                return false;
            });

            if(!isSomeTabsScheduledToBeCreated)
                {this._f_isWindowScheduledToActivationWithoutAnyTabs = true;}

            treeModel.executeWaitedChromeOperations([this]);
        }
        else
        {
        }
    },

    onAfterCrashRestorationDone:function() {
        if(this.chromeWindowObj.id) delete this.chromeWindowObj.id;
    },

    EOC:null
});

var NodeWindowSavedOnCloseAll = NodeWindowSaved.extend({
    init:function(chromeWindowObj) {
        chromeWindowObj['closeDate'] = Date.now();
        this._super(chromeWindowObj);
        this.additionalTextCss = "recentlySavedOnCloseAll";
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeWindowSavedOnCloseAll(this.chromeWindowObj)).copyMarksAndCollapsedFrom(this) },

    EOC:null
});

var NodeWindowSavedAfterCrash = NodeWindowSaved.extend({
    init:function(chromeWindowObj) {
        chromeWindowObj['crashDetectedDate'] = Date.now();
        this._super(chromeWindowObj);
        this.additionalTextCss = "recentlyCrashed";
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeWindowSavedAfterCrash(this.chromeWindowObj)).copyMarksAndCollapsedFrom(this) },

    EOC:null
});

var NodeGroup = NodeWindowSaved.extend({
    init:function() {
        this._super(null, NodeTypesEnum.GROUP);

        this.defaultTitle   = "Group";
        this.defaultFavicon = "img/group-icon.png";
    },

    copyConstructor_withoutSubnodes:function() { return (new NodeGroup()).copyMarksAndCollapsedFrom(this) },

    replaceSelfInTreeBy_mergeSubnodesAndMarks:function(replacer) {
        this.marks.customFavicon = this.getIcon();
        this.marks.customTitle   = this.getNodeText();
        return this._super(replacer);
    },

    EOC:null
});

var NodeWindowActive = NodeWindowBase.extend({
    init:function(chromeWindowObj) {
        this._super(NodeTypesEnum.WINDOW, chromeWindowObj);

        this.defaultTitle   = "Window" + (this.chromeWindowObj.type === "normal" ? "" : " ("+this.chromeWindowObj.type+")");
        this.defaultFavicon = "img/chrome-window-icon-blue.png";

        this.hoveringMenuActions[hoveringMenuCloseAction.id] = hoveringMenuCloseAction;

        this.isRelatedChromeWindowAlive = true;

        if (this.chromeWindowObj && this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'] !== undefined) {
            delete this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'];
        }

    },

    copyConstructor_withoutSubnodes:function() { return (new NodeWindowActive(this.chromeWindowObj)).copyMarksAndCollapsedFrom(this) },

    cloneForCopyInActiveTree_withoutSubnodes:function() { return (new NodeWindowSaved(this.chromeWindowObj)).copyMarksAndCollapsedFrom(this) },

    saveActiveUrlsOnBeforeWinClose:function() {
        if (this.chromeWindowObj && this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'] !== undefined) {
            return;
        }

        var flatTabNodes = [];
        this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees(function(node) {
            if (node instanceof NodeTabBase) {
                flatTabNodes.push(node);
            }
            return false;
        });

        var activeNodeTabsIdexesOnLastWinClose = [];
        for (var i = 0; i < flatTabNodes.length; i++) {
            if (flatTabNodes[i] instanceof NodeTabActive) {
                activeNodeTabsIdexesOnLastWinClose.push(i);
            }
        }

        if (activeNodeTabsIdexesOnLastWinClose.length > 0) {
            this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'] = activeNodeTabsIdexesOnLastWinClose;
        } else {
            if (this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'] !== undefined) {
                delete this.chromeWindowObj['activeNodeTabsIdexesOnLastWinClose'];
            }
        }
    },

    calculateIsProtectedFromGoneOnClose: NodeActiveBase_calculateIsProtectedFromGoneOnClose,

    isAllOpenTabsProtectedFromGoneOnWindowClose:function() {
        var r =  !this.isOnRootSubnodesLevel() || this.calculateIsProtectedFromGoneOnClose();

        if(r) return true;

        forEachNodeInTree_skipSubnodesTraversalOnFalse__noChangesInTree(this.subnodes, function(nodeModel) {
            if( ((nodeModel.type !== NodeTypesEnum.TAB) || nodeModel.isCustomMarksPresent()) )
                {r = true;}
            return !r;

        });

        return r;
    },

    isAnOpenWindow:function() {
        return true;
    },

    isSavedOrOpenTabsOrganizer:function(forTabInChromeWindowId) {
        if(this.chromeWindowObj && this.chromeWindowObj.type && this.chromeWindowObj.type === "popup" && this.chromeWindowObj.id !== forTabInChromeWindowId)
            {return false;}

        return true;
    },

    isFocusedWindow:function() { return this.chromeWindowObj.focused; },

    setChromeWindowObjFocused:function(newFocusedState) {
        if(newFocusedState === this.chromeWindowObj.focused) return;

        var newChromeWindowObj = oneLevelObjectClone(this.chromeWindowObj);
        newChromeWindowObj.focused = newFocusedState;

        this.updateChromeWindowObj(newChromeWindowObj);

    },

    onNodeDblClicked: NodeWindowActive_focusThisWindow_withoutScrollToView,

    countSelf:function(statData) {
        statData['nodesCount']      = statData['nodesCount']      ? statData['nodesCount']+1      : 1;
        statData['activeWinsCount'] = statData['activeWinsCount'] ? statData['activeWinsCount']+1 : 1;
    },

    performChromeRemove:function (protectFromDeleteOnChromeRemovedEvent, storeCloseTime) {
        if(protectFromDeleteOnChromeRemovedEvent) {
            this.protectFromDeleteOnClose(storeCloseTime);

            this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees( function(node) {
                node.protectFromDeleteOnClose(storeCloseTime);
                node.setTheWasSavedOnWinCloseFlagForAlternativeRestore();
                return false;
            });
        }

        var this_chromeWindowObj = this.chromeWindowObj;
        if(true)
            {chrome.windows.get(this_chromeWindowObj.id, {}, function(chromeWindowObj) {
                copyPositionAndSize(chromeWindowObj, this_chromeWindowObj);
                chrome.windows.remove(this_chromeWindowObj.id);
            });}
        else
            {chrome.windows.remove(this_chromeWindowObj.id);}
    },


    iterateOverOurOwnOpenTabNodes: function(f) {
        var tabIndexInHierarchy = 0;
        return this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees( function(node){
            if(node.type === NodeTypesEnum.TAB) return f(node, tabIndexInHierarchy++);
            return false;
        });
    },

    getWindowTabIndexOfOpenTabIftheyPlacedDirectlyAfterGivenNode:function(nodeModel) {
        var tabIndexInHierarchy = 0;
        this.findNodeInWindowSubtree_skipOnOthereWindowsSubtrees( function(node){
            if(node.type === NodeTypesEnum.TAB) tabIndexInHierarchy++;
            if(nodeModel === node) return true;

            return false;
        });

        return tabIndexInHierarchy;
    },

    setActiveTab: function(tabId) {
        var _this = this;
        this.iterateOverOurOwnOpenTabNodes( function(openTabNode) {
            openTabNode.setChromeTabObjActive(openTabNode.chromeTabObj.id === tabId);


            return false;
        });



    },

    reorderAndPerformReattachsAllTabsInChromeWindowAcordingToOrderInTabsOutlinerHierarchy: function() {
        var targetWinId = this.chromeWindowObj.id;

        this.iterateOverOurOwnOpenTabNodes( function(openTabNode, tabIndexInHierarchy) {
            openTabNode.requestСhromeToMoveTab(targetWinId, tabIndexInHierarchy);

            return false;
        });
    },

    findAlifeTabInOwnTabsByIndex: function(chromeTabIndexInWindow) {
        return this.iterateOverOurOwnOpenTabNodes( function(openTabNode, tabIndexInHierarchy) {
            if(tabIndexInHierarchy === chromeTabIndexInWindow) return true;

            return false;
        });
    },

    onAlifeWindowClosedByChrome_removeSelfAndPromoteSubnodesInPlace_orConvertToSavedIfMarksOrTextNodesPresent: function () {
        if( this.subnodes.length > 0 || this.calculateIsProtectedFromGoneOnClose() )
        {
            this.replaceSelfInTreeBy_mergeSubnodesAndMarks( this._f_storeCloseTimeOnClose ? new NodeWindowSavedOnCloseAll(this.chromeWindowObj) : new NodeWindowSaved(this.chromeWindowObj) );
        }
        else
        {
            this.removeOwnTreeFromParent();
        }
    },

    supressUnexpectedIdErrorOnChromeRemovedEvent:function() {
        supressUnexpectedRemovedWindowIdErrorFor(this.chromeWindowObj.id);
    },

    fromChrome_onTabCreated:function (chromeTabObj, tryRelateNewTabToOpener ) {
        var newTabNode = new NodeTabActive(chromeTabObj);

        var applyTreeStyleTabAlgorith = chromeTabObj.openerTabId && !isNewTab(chromeTabObj) && tryRelateNewTabToOpener;

        var openerTabNode = applyTreeStyleTabAlgorith ? this.findAlifeTabInOwnTabsById(chromeTabObj.openerTabId) : null;

        if(applyTreeStyleTabAlgorith && !openerTabNode)
            {console.error("ERROR############# onTabCreated # Cannot find openerTabNode in window hierarchy. windowId: ",this.chromeWindowObj.id, "openerTabId:",chromeTabObj.openerTabId);}

        var indexInOpenerDirectSubnodes = -1;
        if(openerTabNode) {
            if(openerTabNode.subnodes.length === 0) {
                var chromeWindowTabIndexIfInsertedAfter = this.getWindowTabIndexOfOpenTabIftheyPlacedDirectlyAfterGivenNode(openerTabNode);
                if(chromeWindowTabIndexIfInsertedAfter === chromeTabObj.index) indexInOpenerDirectSubnodes = 0;
            } else {
                for(var subnodesIndex = openerTabNode.subnodes.length-1; subnodesIndex >= 0; subnodesIndex--) {
                    var chromeWindowTabIndexIfInsertedAfter = this.getWindowTabIndexOfOpenTabIftheyPlacedDirectlyAfterGivenNode(openerTabNode.subnodes[subnodesIndex]);

                    if(chromeWindowTabIndexIfInsertedAfter === chromeTabObj.index) {
                        indexInOpenerDirectSubnodes = subnodesIndex+1;
                        break;
                    }
                }
            }
        }

        if(openerTabNode && indexInOpenerDirectSubnodes >= 0) {
            openerTabNode.insertSubnode(indexInOpenerDirectSubnodes, newTabNode);
        } else {
            var nodeToShiftDown = this.findAlifeTabInOwnTabsByIndex(chromeTabObj.index);

            if(!nodeToShiftDown)
                {this.insertAsLastSubnode(newTabNode);}
            else
                {nodeToShiftDown.insertAsPreviousSibling(newTabNode);}
        }

        this.fromChrome_onAlifeTabAppearInHierarchy();

        return newTabNode;
    },

    fromChrome_onAlifeTabAppearInHierarchy:function () {
         if(this.deleteEmptyTabIdAfterAnyMoveTabOrCreateTabSucceded !== undefined)
         {
             chrome.tabs.remove(this.deleteEmptyTabIdAfterAnyMoveTabOrCreateTabSucceded);
             delete this.deleteEmptyTabIdAfterAnyMoveTabOrCreateTabSucceded;
         }
    },

    updateChromeWindowObjOrConvertToSavedIfNoActiveTabNodesCreated:function(chromeActiveWindowObjectsList, listOfWindowNodesThatMustBeConvertedToSaved) {
        var ourChromeWindowObjInActiveList = findById(chromeActiveWindowObjectsList, this.chromeWindowObj.id);

        if( ourChromeWindowObjInActiveList && !!ourChromeWindowObjInActiveList.haveActiveTabNodesInTree ) {
            ourChromeWindowObjInActiveList.isUsedByNode = true;
            this.updateChromeWindowObj(ourChromeWindowObjInActiveList);
        } else {
            listOfWindowNodesThatMustBeConvertedToSaved.push(this);
        }

        return null;
    },

    EOC:null
});

function NodeActiveBase_calculateIsProtectedFromGoneOnClose() {
    return this.isProtectedFromGoneOnCloseCache = !!this._f_convertToSavedOnClose || this.isCustomMarksPresent() || this.isSomethingExeptUnmarkedActiveTabPresentInDirectSubnodes();
}


function ActiveTree_executeWaitedChromeOperations(nodesTree) {

    var _this_activetree = this;

    forEachNodeInTree_noChangesInTree(nodesTree, function(node) {

        if(Boolean(node.isSavedOrOpenTabsOrganizer()) && !node.isRelatedChromeWindowAlive && Boolean(node._f_isWhantRequestNewWindowCreation))
        {
            var waitingWin = node;
            waitingWin._f_isWhantRequestNewWindowCreation = false;

            _this_activetree.requestNewAlifeWindowForNode(waitingWin);
        }

        if(Boolean(node.isSavedOrOpenTabsOrganizer()) && Boolean(node.isRelatedChromeWindowAlive) && Boolean(node._f_isWhantRequestTabsMove))
        {
            var targetWin = node;
            targetWin._f_isWhantRequestTabsMove = false;

            targetWin.reorderAndPerformReattachsAllTabsInChromeWindowAcordingToOrderInTabsOutlinerHierarchy();
        }

        var relatedTabOrganizer;
        if(    Boolean(node._f_isWhantRequestNewTabCreation)
            && (relatedTabOrganizer = node.findFirstSavedOrOpenTabsOrganizerInPathToRoot())
            && relatedTabOrganizer.isRelatedChromeWindowAlive )
        {
            var waitingTab = node;

            waitingTab._f_isWhantRequestNewTabCreation = false;
            _this_activetree.requestNewAlifeTabForNode(relatedTabOrganizer, waitingTab);
        }

    });
}

function chrome_deleteLastEmptyTabInWindow(windowId) {
    chrome.tabs.getAllInWindow(windowId, function(tabsList) {
        if(tabsList.length > 0)
        {
            var tabToDelete = tabsList[tabsList.length-1];
            if(tabToDelete.url === "chrome://newtab/")
                {chrome.tabs.remove(tabToDelete.id);}
        }
    });
}

function chrome_openUrlInNewWindow(url) {
var createData =  {
        url,
        'type': 'normal',
        'left':450,
        'top':1,
        'width':900,
        'focused':true
    };
    chrome.windows.create(createData);
}


var hoveringMenuCloseAction     = { 'id' : "closeAction"  ,    'performAction' : CloseAction_performAction  };
var hoveringMenuDeleteAction    = { 'id' : "deleteAction" ,    'performAction' : DeleteAction_performAction };
var hoveringMenuEditTitleAction = { 'id' : "editTitleAction" , 'performAction' : EditTitle_performAction };
var hoveringMenuSetCursorAction = { 'id' : "setCursorAction" , 'performAction' : SetCursor_performAction };


function performClose(node, protectFromDeleteOnChromeRemovedEvent) {
    node.performChromeRemove(protectFromDeleteOnChromeRemovedEvent);
    if(node.colapsed) {
        forEachNodeInTree_noChangesInTree(node.subnodes, function(node){
            node.performChromeRemove(protectFromDeleteOnChromeRemovedEvent);
        });
    }
}

function CloseAction_performAction(node, portToViewThatRequestAction) {
    performClose(node, true);
}

function DeleteAction_performAction(node, portToViewThatRequestAction) {
    performClose(node, false);

    var deletedHierarchy;

    if(node.colapsed) {
        deletedHierarchy = node.deleteHierarchy_MoveCursor();
    } else {
        deletedHierarchy = node.removeSelfAndPromoteSubnodesInPlace();
    }

    deletedHierarchy.supressUnexpectedIdErrorOnChromeRemovedEvent();
    forEachNodeInTree_noChangesInTree(deletedHierarchy.subnodes, function(node){
        node.supressUnexpectedIdErrorOnChromeRemovedEvent();
    });
}

function EditTitle_performAction(node, portToViewThatRequestAction) {
    node.editTitle(portToViewThatRequestAction);
}

function SetCursor_performAction(node, portToViewThatRequestAction) {
    requestCaller_setCursorToNodeOrToFirstCollapsedParent(portToViewThatRequestAction, node, false);
}


var ActionLinkModelBase = Class.extend({
    init:function(nodeConstructor, postInsertAction){
        this.nodeConstructor = nodeConstructor;
        this.postInsertAction = postInsertAction;
        this.dataForNodeConstructor = null;

        this.subnodes = [];
        this.newNode = null;

        this.idMVC = "noidmvc_thisis_ActionLinkModelBase";
    },

    setDataForNodeConstructor:function(str) {
        this.dataForNodeConstructor = str;
    },

    copyConstructor_withoutSubnodes:function() {
        return this.newNode = this.nodeConstructor(this.dataForNodeConstructor);
    },

    cloneForCopyInActiveTree_withoutSubnodes:function() {
        return this.copyConstructor_withoutSubnodes();
    },

    isNotCoveredByWindowActiveTabsPresentInHierarchy:function() {
        return false;
    },

    removeOwnTreeFromParent:function() {
    },


    performAfterDropAction:function(port) {
        if(this.postInsertAction) this.postInsertAction(this.newNode, port, this.dataForNodeConstructor);

        this.newNode.setCursorHereOrToFirstCollapsedParent(port);

        this.newNode = null;
    },

    performAfterDropActionForDragedModelHierarchy:function(port) {
        this.performAfterDropAction(port);
        for(var i = 0; i < this.subnodes.length; i++)
            {this.subnodes[i].performAfterDropActionForDragedModelHierarchy(port);}
    }
});

async function getOption(optionName) {
    return (await chrome.storage.local.get(optionName))[optionName];
}
