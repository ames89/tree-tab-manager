"use strict";

var tiles = {
    rexmark:{src:"tree/img/tagicons/test/exmark_red_s1.png", w:8, h:18},
    gexmark:{src:"tree/img/tagicons/test/exmark_green_s1.png", w:8, h:18},
    ystar:{src:"tree/img/tagicons/test/star_yellow_s1.png", w:17, h:16},
    vstar:{src:"tree/img/tagicons/test/star_violet_s1.png", w:17, h:16},
    bigstar:{src:"tree/img/tagicons/test/star_big_s1.png", w:29, h:27},
    work:{src:"tree/img/tagicons/test/work_s1.png", w:45, h:18},

    nodeanchor_no_subnodes:{src:"tree/img/treetiles/correlatestyle/node_anchor_no_subnodes_s1.png", w:15, h:16, className:"rellinetiles"},
    nodeanchor_colapsed:{src:"tree/img/treetiles/correlatestyle/node_anchor_colapsed_s1.png", w:15, h:16, className:"rellinetiles"},
    nodeanchor_expanded:{src:"tree/img/treetiles/correlatestyle/node_anchor_expanded_s1.png", w:15, h:16, className:"rellinetiles"},

    lineto_last_subnode:{src:"tree/img/treetiles/correlatestyle/lineto_last_subnode_s1.png", w:15, h:16, className:"rellinetiles"},
    lineto_subnode:{src:"tree/img/treetiles/correlatestyle/lineto_subnode_s1.png", w:15, h:16, className:"rellinetiles"},
    line_vertical:{src:"tree/img/treetiles/correlatestyle/line_vertical_s1.png", w:15, h:1, className:"rellinetiles"},
    line_horizontal:{src:"tree/img/treetiles/correlatestyle/line_horizontal_s1.png", w:1, h:16, className:"rellinetiles"},
    icons_separator:{src:"tree/img/treetiles/correlatestyle/icons_separator_s1.png", w:5, h:16, className:"rellinetiles"}
};
var incorect_tiles_size_warning_alert_was_fires = false;

function onClick_hoveringMenu_expandCollapseBtn() {
    dispatchBubledCustomEvent(this, 'node_expand_collapse_anchor_activated');
}

function onClick_hoveringMenu_actionBtn() {
    dispatchBubledCustomEvent(this, 'hovering_menu_action_btn_activated', {'actionId':this.id});
}


function makeHoveringMenu(window_) {
    var r = window_.document.createElement("span"); r.className = "hoveringMenu_container";

    r._ref_actionButtonsContainer = window_.document.createElement("span"); r._ref_actionButtonsContainer.className = "hoveringMenu_panel";
    r.appendChild(r._ref_actionButtonsContainer);

    r._ref_hoveringMenu_expandCollapseBtn = document.createElement("div");  r._ref_hoveringMenu_expandCollapseBtn.className = "hoveringMenu_expandCollapseBtn";
    r._ref_hoveringMenu_expandCollapseBtn.onclick = onClick_hoveringMenu_expandCollapseBtn;

    r.addActionButton = function(action) {
        if(!action) return;

        var b = this.ownerDocument.createElement("span");
        b.className = "hoveringMenu_"+action.id;
        b.id = action.id;
        b.onclick = onClick_hoveringMenu_actionBtn;
        this._ref_actionButtonsContainer.appendChild(b);
    };
    r.setOwner = function(owner) {
        this._ref_owner = owner;

        if(owner) {
            this._ref_actionButtonsContainer.innerHTML = "";

            if(this._ref_owner._ref_nodeModel.isSubnodesPresent())
                {this._ref_actionButtonsContainer.appendChild(this._ref_hoveringMenu_expandCollapseBtn);}

            var actions = this._ref_owner._ref_nodeModel.getHoveringMenuActions();

            if(this._ref_owner._ref_treeView.isOneClickToActivateMode && window['isKeysAndcontextMenuActionsEnabled'])
                {this.addActionButton(actions['setCursorAction']);}

            this.addActionButton(actions['editTitleAction']);
            this.addActionButton(actions['deleteAction']);
            this.addActionButton(actions['closeAction']);
        }
    };
    r.getOwner = function() {
        return this._ref_owner;
    };


    return r;
}

function makeDragFeedbackAsFirstChild(window_) {
    var i = window_.document.createElement("img");
    i.src = "tree/img/drag_feedback_as_first_child.png";
    i.style.cssText = "pointer-events:none;";

    var r =  window_.document.createElement("div");
    r.id = "dragFeedback";

    r.appendChild(i);

    return r;
}

function makeDragFeedbackAsSibling(window_) {
    var i =  window_.document.createElement("img");
    i.src = "tree/img/drag_feedback_as_sibling.png";
    i.style.cssText = "pointer-events:none;position:absolute;bottom:-9px";

    var r =  window_.document.createElement("div");
    r.id = "dragFeedback";

    r.appendChild(i);

    return r;
}

function findAbsolutePosition(obj)
{
    var box = obj.getBoundingClientRect(),
        doc = obj.ownerDocument,
        body = doc.body,
        docElem = doc.documentElement,
        clientTop = docElem.clientTop || body.clientTop || 0,
        clientLeft = docElem.clientLeft || body.clientLeft || 0,
        top  = box.top  + window.pageYOffset - clientTop,
        left = box.left + window.pageXOffset - clientLeft;
    return { top, left };

}


function makeTileDom(tile, parameters)
{
    var r = new Image();
    r.src = tile.src;
    if(parameters && parameters.style)     r.style.cssText = parameters.style;
    if(parameters && parameters.w)         r.style.width   = parameters.w; else r.width = tile.w;
    if(parameters && parameters.h)         r.style.height  = parameters.h; else r.height = tile.h;
    if(parameters && parameters.className) r.className     = parameters.className; else if(tile.className) r.className = tile.className;

    r.onload = function() {
        var warningsPresent = false;

        if (this.naturalWidth != tile.w) {
            warningsPresent = true;
            if (typeof console != "undefined") console.warn("Warning: tile " + this.src + " have incorect width, provided:" + tile.w + " must be:" + this.naturalWidth, tile, this);
        }
        if (this.naturalHeight != tile.h) {
            warningsPresent = true;
            if (typeof console != "undefined") console.warn("Warning: tile " + this.src + " have incorect height, provided:" + tile.h + " must be:" + this.naturalHeight, tile, this);
        }

        if (warningsPresent && !incorect_tiles_size_warning_alert_was_fires) {
            alert("Warning. Some tiles was declared with incorect size, see console log for details.");
            incorect_tiles_size_warning_alert_was_fires = true;
        }
    };

    return r;
}


function makeRelIconDom(icontile)
{

    var r = document.createElement("span");

    var rellinerowheight = tiles.line_horizontal.h;

    r.style.cssText = "display:inline-block; position:relative; width:"+icontile.w+"px;height:"+rellinerowheight+"px;";

    var icon = makeTileDom(icontile);
    icon.style.cssText = "position:absolute; top:"+(rellinerowheight - icontile.h)/2+"px";
    r.appendChild(icon);

    return r;
}

var tiles_line_horizontal_w100 = makeTileDom(tiles.line_horizontal, {w:"100%"});
function makeRelLineWithIconsDom(window_, icons)
{
    if(!icons || icons.length === 0)
        {return tiles_line_horizontal_w100;}



    var r = window_.document.createElement("table"); r.className = "relllineiconstable";

    var row = r.insertRow(-1);

    var iconscontainer = row.insertCell(-1);

    iconscontainer.appendChild( makeTileDom(tiles.line_horizontal, {w:"5"}) );

    icons.forEach( function(icon) {
        iconscontainer.appendChild( makeTileDom(tiles.icons_separator) );
        iconscontainer.appendChild( makeRelIconDom(icon) );
    });

    iconscontainer.appendChild( makeTileDom(tiles.icons_separator) );

    var fillercontainer = row.insertCell(-1);
    fillercontainer.style.width = "100%";
    fillercontainer.appendChild( tiles_line_horizontal_w100 );

    return r;
}
function NodeTextWithAnchorDom_createStatBlockInnerHtml(nodeModel) {
    var subnodesStatistic = nodeModel.countSubnodesStatsBlockData();
    if(subnodesStatistic['nodesCount'] === subnodesStatistic['activeTabsCount']) delete subnodesStatistic['nodesCount'];
    var r = '';
    for(var s in subnodesStatistic)
        {if(Object.prototype.hasOwnProperty.call(subnodesStatistic, s) && subnodesStatistic[s] > 0)
            {r += '<span class="' + s + '">' + subnodesStatistic[s] + '</span>';}}

    return r;
}

function NodeTextWithAnchorDom_updateNodeAnchorImageAndCollapsedStatDom(window_, nodeModel, isCursored) {
    this.updateCssClasses(nodeModel, isCursored);

    if(nodeModel.colapsed && nodeModel.isSubnodesPresent()) {
        if(!this._ref_collapsedNodesInfoDom) {
            this._ref_collapsedNodesInfoDom = window_.document.createElement("span"); this._ref_collapsedNodesInfoDom.className = "collapsedNodesInfo " + nodeModel.titleCssClass;
            this._ref_collapsedNodesInfoDom.addEventListener('mousedown', fireExpandCollapseAnchorEventOnSelf, false);

            this.insertBefore(this._ref_collapsedNodesInfoDom, this.firstChild) ;
        }

        this._ref_collapsedNodesInfoDom.innerHTML = NodeTextWithAnchorDom_createStatBlockInnerHtml(nodeModel);
    }
    else {
        if(this._ref_collapsedNodesInfoDom) { this.removeChild(this._ref_collapsedNodesInfoDom); this._ref_collapsedNodesInfoDom = null; }
    }
}

function NodeTextWithAnchorDom_updateNodeTitle(nodeModel, isCursored, isFullTreeBuild) {
    var nodeIcon              = nodeModel.getIcon();
    var nodeIconForHtmlExport = nodeModel.getIconForHtmlExport();
    this.href                                          =  nodeModel.getHref();
    if(nodeIcon !== null) {
        if(isFullTreeBuild) {
            if(nodeIcon.indexOf(':') === -1)
                {this._ref_nodeFaviconDom.src =  nodeIcon;}
            else
                {this._ref_nodeFaviconDom.dataset['iconSrcDefferedLoad'] = nodeIcon;}
        } else {
            this._ref_nodeFaviconDom.src =  nodeIcon;
        }
    }
    if(nodeIconForHtmlExport) this._ref_nodeFaviconDom.dataset['nodeIconForHtmlExport'] = nodeIconForHtmlExport;


    if(nodeModel.isLink && nodeModel.getCustomTitle())
        {this._ref_nodeTextDom.innerHTML   = '<span class="tab_comment">' + nodeModel.getCustomTitle() + '</span>' + nodeModel.getNodeText();}
    else
        {this._ref_nodeTextDom.textContent =  nodeModel.getNodeText();}

    this.updateCssClasses(nodeModel, isCursored);
}

function isSimleLeftClickWithoutKeybModifiers(event){
    var isLeftClick =  (event.which == null) ?  (event.button <= 1) :  (event.which == 1);

    return isLeftClick && !event.ctrlKey && !event.shiftKey;
}

function NodeTextWithAnchorDom_preventDefaultOnSimpleLMBClick(event){
    if( isSimleLeftClickWithoutKeybModifiers(event) )
        {event.preventDefault();}
}

function dispatchBubledCustomEvent(domElem, eventType, detail) {
    var evt = document.createEvent('CustomEvent');
    evt.initCustomEvent(eventType, true, true, detail );

    var isPreventDefaultFlagSet = !domElem.dispatchEvent(evt);

    return isPreventDefaultFlagSet;
}

function isClickOnAnchorArea(nodeTextWithAnchorDomObjThis, event) {


    return nodeTextWithAnchorDomObjThis === event.srcElement && event.offsetX < 40;
}

function NodeTextWithAnchorDom_detectAndFireExpandCollapseAnchorEvent(event){
    if( isClickOnAnchorArea(this, event) )
        {dispatchBubledCustomEvent(this, 'node_expand_collapse_anchor_activated');}
}

function fireExpandCollapseAnchorEventOnSelf(event){
    dispatchBubledCustomEvent(this, 'node_expand_collapse_anchor_activated');
}

function NodeTextWithAnchorDom_onHover(event){
    dispatchBubledCustomEvent(this.parentNode, 'node_hovered');
}

function NodeTextWithAnchorDom_onActivated(event){
    if( isSimleLeftClickWithoutKeybModifiers(event) && !isClickOnAnchorArea(this, event) ) {
        dispatchBubledCustomEvent(this.parentNode, 'node_activated', {'altKey': event['altKey']});
        event.preventDefault();
    }
}

function NodeTextWithAnchorDom_onFocused(event){
    dispatchBubledCustomEvent(this.parentNode, 'node_focused');
}

function NodeTextWithAnchorDom_isInEditMode() {
    return this._ref_nodeFaviconAndTextContainerDom.contentEditable === "true";
}

function NodeTextWithAnchorDom_setEditMode(isEditMode) {
    return this._ref_nodeFaviconAndTextContainerDom.contentEditable = isEditMode ? "true" : "inherit";
}

function NodeTextWithAnchorDom_updateCssClasses(nodeModel, isCursored) {
    var classes = "nodeTitleContainer "
            + nodeModel.titleCssClass
            + "NTC NTC-" + nodeModel.titleBackgroundCssClass;

    var isColapsedSubnodes = nodeModel.colapsed;
    var isSubnodesPresent  = nodeModel.isSubnodesPresent();

    if(!isSubnodesPresent) classes += " nosubnodes";
    else                   classes += (isColapsedSubnodes ? " collapsedsubnodes" : " expandedsubnodes");

    if(nodeModel.isSelectedTab())              classes += " selectedtab";
    if(nodeModel.isFocusedWindow())            classes += " focusedwindow";
    if(nodeModel.isProtectedFromGoneOnClose()) classes += " protected";
    if(nodeModel.getNodeContentCssClass())     classes += " NCC-NTC-" + nodeModel.getNodeContentCssClass();

    if(isCursored) classes += " " + cursoredNodeCssClass;

    if(this.className != classes) this.className = classes;
}

function makeNodeTextWithAnchorDom(window_, nodeModel, isOneClickToActivateMode, isCursored, isFullTreeBuild)
{
    var rNodeTitleContainer = window_.document.createElement(nodeModel.isLink ? "a" : "div");

    rNodeTitleContainer.updateCssClasses                         = NodeTextWithAnchorDom_updateCssClasses;
    rNodeTitleContainer.updateNodeTitle                          = NodeTextWithAnchorDom_updateNodeTitle;
    rNodeTitleContainer.isInEditMode                             = NodeTextWithAnchorDom_isInEditMode;
    rNodeTitleContainer.setEditMode                              = NodeTextWithAnchorDom_setEditMode;
    rNodeTitleContainer.updateNodeAnchorImageAndCollapsedStatDom = NodeTextWithAnchorDom_updateNodeAnchorImageAndCollapsedStatDom;

    rNodeTitleContainer.addEventListener('click',                                          NodeTextWithAnchorDom_preventDefaultOnSimpleLMBClick, false);
    rNodeTitleContainer.addEventListener('mousedown',                                      NodeTextWithAnchorDom_detectAndFireExpandCollapseAnchorEvent, false);
    rNodeTitleContainer.addEventListener('mousedown',                                      NodeTextWithAnchorDom_onFocused, false);
    rNodeTitleContainer.addEventListener('mouseover',                                      NodeTextWithAnchorDom_onHover, false);
    rNodeTitleContainer.addEventListener(isOneClickToActivateMode ? 'click' : 'dblclick',  NodeTextWithAnchorDom_onActivated, false);


    rNodeTitleContainer.updateNodeAnchorImageAndCollapsedStatDom(window_, nodeModel, isCursored);

    if(nodeModel.needFaviconAndTextHelperContainer) {
        var nodeFaviconAndTextHelperContainerDom = window_.document.createElement("div"); nodeFaviconAndTextHelperContainerDom.className = "nodeFaviconAndTextHelperContainer " + nodeModel.titleCssClass;
        rNodeTitleContainer.appendChild(nodeFaviconAndTextHelperContainerDom) ;
    }

    rNodeTitleContainer._ref_nodeFaviconAndTextContainerDom = nodeFaviconAndTextHelperContainerDom ? nodeFaviconAndTextHelperContainerDom : rNodeTitleContainer ;

    if(nodeModel.getIcon() != null) {
        var favicon = window_.document.createElement("img"); favicon.className = "node_favicon " + nodeModel.titleCssClass + "_favicon";
        rNodeTitleContainer._ref_nodeFaviconAndTextContainerDom.appendChild(favicon);
    }

    var text    = window_.document.createElement("span"); text.className = "node_text "+nodeModel.titleCssClass + "_text";
    text.setAttribute("draggable", "true");

    if(nodeModel.additionalTextCss) text.className += " " + nodeModel.additionalTextCss;

    if(nodeModel.getNodeTextCustomStyle()) text.style.cssText = nodeModel.getNodeTextCustomStyle();

    rNodeTitleContainer._ref_nodeFaviconAndTextContainerDom.appendChild(text);

    rNodeTitleContainer._ref_nodeFaviconDom = favicon;
    rNodeTitleContainer._ref_nodeTextDom  = text;

    rNodeTitleContainer.updateNodeTitle(nodeModel, isCursored, isFullTreeBuild);

    return rNodeTitleContainer;
}

var SubnodesListView = function(){

};


var cursoredNodeCssClass = "currentNode";

function getRowDomFromEvent_orNull(e) {
    for(var element = e.target; element.parentNode;  element = element.parentNode)
        {if(element.parentNode._ref_treeView) break;}

    return element.parentNode;
}

function TreeView(window_, treeModel, thisTreeTabIndex, bottomMainPanelHeight, isEnableContextMenu, globalViewId, backgroundport, modelInstanceId) {
    this.instanceUnicalClipboardDataMimeType = 'application/x-tabsoutliner-instaneid'+modelInstanceId+'-idmvc'

    this.currentlyDragedIdMVC;
    this.backgroundport = backgroundport;
    this.globalViewId_ICursorOwner = globalViewId;
    this.cursoredNodeIdMVC  = null;

    this.treeTabIndex = thisTreeTabIndex;

    this.activatePrompt = initModalPrompt(window_);
    this.activateContextMenu = initContextMenu(window_);


    this.bottomMainPanelHeight = bottomMainPanelHeight;

    this.currentDragFeedbackHolder = null;
    this.dragFeedbackAsFirstChild = makeDragFeedbackAsFirstChild(window_);
    this.dragFeedbackAsSibling    = makeDragFeedbackAsSibling(window_);
    this.dragFeedback = this.dragFeedbackAsFirstChild;

    this.dragFeedbackDefferedDrawTimer = null;
    this.hoveringMenu = makeHoveringMenu(window_);


    this.isOneClickToActivateMode = !!localStorage['oneClickToOpen'];


    this.currentSessionRowDom = makeNodeRowDom( window_, treeModel[0], this, true );

    this.connectClipboardListeners(window_);
    if(isEnableContextMenu) this.connectContextMenu();




}


function getNodeRowDomByIdMVC(idMVC) {
    return document.getElementById(idMVC);
}

TreeView.prototype = {
    PAGE_UP_DOWN_REPEAT:10,




    getRowDomByIdMVC : function(idMVC) {
        return document.getElementById(idMVC);
    },

    connectContextMenu : function() {
        this.currentSessionRowDom.addEventListener('contextmenu', function(e) {
            if(e.shiftKey) return true;

            var rowDom = getRowDomFromEvent_orNull(e);
            if(rowDom) {
                rowDom._ref_treeView.setCursorToRowDom(rowDom);
                rowDom._ref_treeView.activateContextMenu(e);
                e.preventDefault();
            }
        }, false);

    },

    activateCurrentNode : function(isAlternativeRestore) {

        this.backgroundport.postMessage({request:"request2bkg_activateNode", targetNodeIdMVC:this.cursoredNodeIdMVC, isAlternativeRestore });
    },

    activateHoveringMenuActionOnCurrentNode : function( actionId ) {
        this.backgroundport.postMessage({request:"request2bkg_activateHoveringMenuActionOnNode", targetNodeIdMVC:this.cursoredNodeIdMVC, actionId });
    },

    editCurrentNodeNote : function() {
        this.activateHoveringMenuActionOnCurrentNode('editTitleAction');
    },

    deleteCurrentNode : function() {
        this.activateHoveringMenuActionOnCurrentNode('deleteAction');
    },

    deleteCurrentHierarchy : function() {
        this.backgroundport.postMessage({request:"request2bkg_deleteHierarchy", targetNodeIdMVC:this.cursoredNodeIdMVC});
    },

    saveCloseCurrentNode : function() {
        this.activateHoveringMenuActionOnCurrentNode('closeAction');
    },

    moveHierarchy : function(hierarchyIdMVC, whereRelativeToAnchorModel, anchorModel) {
        if(!anchorModel || !hierarchyIdMVC) return;

        var dropTarget = selectDropTarget(whereRelativeToAnchorModel, anchorModel);
        this.backgroundport.postMessage({request:"request2bkg_moveHierarchy", dropTarget, hierarchyToMoveIdMVC:hierarchyIdMVC });
    },

    moveCurrentNode_levelDown : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_NEXT_SIBLING,  getParentRowDom(cursoredRowDom) );
    },

    moveCurrentNode_levelUp : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_LAST_SUBNODE,   findPrevSibling_RowDom(cursoredRowDom) );
    },

    moveCurrentNode_up : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_PREV_SIBLING,   findPrevSibling_ifAbsent_parent_RowDom(cursoredRowDom) );
    },

    moveCurrentNode_down : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_NEXT_SIBLING,   findNextSibling_ifAbsent_anyParentsNextSibling_RowDom(cursoredRowDom) );
    },

    moveCurrentNode_asFirstSiblingInSameLevel : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_FIRST_SUBNODE,   getParentRowDom(cursoredRowDom) );
    },

    moveCurrentNode_asLastSiblingInSameLevel : function() {
        let cursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);  if(!cursoredRowDom) return;

        this.moveHierarchy(this.cursoredNodeIdMVC, AS_LAST_SUBNODE,   getParentRowDom(cursoredRowDom) );
    },

    actionFlattenTabsHierarchy : function() {

        this.backgroundport.postMessage({request:"request2bkg_actionFlattenTabsHierarchy", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    actionMoveWindowToTheEndOfTree : function() {
        this.backgroundport.postMessage({request:"request2bkg_actionMoveWindowToTheEndOfTree", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    actionOpenLinkInNewWindow : function() {
        var model = this.ICursorOwner_getNodeModelAtCursor(); if(!model) return;
        var href = model.getHref(); if(!href) return;

        chrome.windows.getAll({}, function(chromeWindowObjects) {
            var chromeWindowObj = {'top':11, 'left':11, 'id':0};

            chromeWindowObjects.forEach(function(winobj) {
                if( winobj['type'] == 'normal' && winobj['id'] >= chromeWindowObj.id ) chromeWindowObj = winobj;
            });

            chrome.windows.create({
                'url': href,
                'top': chromeWindowObj.top + 11,
                'left': chromeWindowObj.left + 11,
                'height': chromeWindowObj.height,
                'width': chromeWindowObj.width
            });
        });
    },

    actionOpenLinkInNewTab : function() {
        var model = this.ICursorOwner_getNodeModelAtCursor(); if(!model) return;
        var href = model.getHref(); if(!href) return;

        window.open(href, '_blank');
    },



    addNoteAsParentOfCurrentNode : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAsParentOfCurrentNode", targetNodeIdMVC:this.cursoredNodeIdMVC });

    },

    addNoteAsFirstSubnodeOfCurrentNode : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAsFirstSubnodeOfCurrentNode", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    addNoteAsLastSubnodeOfCurrentNode : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAsLastSubnodeOfCurrentNode", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    addNoteAsPrevSiblingOfCurrentNode : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAsPrevSiblingOfCurrentNode", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    addNoteAsNextSiblingOfCurrentNode : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAsNextSiblingOfCurrentNode", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    addNoteAtTheEndOfTree : function() {
        this.backgroundport.postMessage({request:"request2bkg_addNoteAtTheEndOfTree"});
    },

    actionAddSeparatorBelove : function() {
        this.backgroundport.postMessage({request:"request2bkg_actionAddSeparatorBelove", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    actionAddGroupAbove : function() {
        this.backgroundport.postMessage({request:"request2bkg_actionAddGroupAbove", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },



    moveCursor_toFirstSiblingInSameLevel : function() {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_toFirstSiblingInSameLevel", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },

    moveCursor_toLastSiblingInSameLevel : function() {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_toLastSiblingInSameLevel", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },



    moveCursor_up : function(bySiblings) {
        this.moveCursorUp(1);
    },

    moveCursor_pageUp : function() {
        this.moveCursorUp(this.PAGE_UP_DOWN_REPEAT);

    },

    moveCursorUp:function(repeat) {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_up", targetNodeIdMVC:this.cursoredNodeIdMVC, repeat });
    },


    moveCursor_down : function(bySiblings) {
        this.moveCursorDown(1);
    },

    moveCursor_pageDown : function() {
        this.moveCursorDown(this.PAGE_UP_DOWN_REPEAT);
    },

    moveCursorDown:function(repeat) {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_down", targetNodeIdMVC:this.cursoredNodeIdMVC, repeat });
    },


    moveCursor_toFirstSubnode : function() {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_toFirstSubnode_expandIfCollapsed", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },


    moveCursor_toParent_butNotToRoot : function() {
        this.backgroundport.postMessage({request:"request2bkg_moveCursor_toParent_butNotToRoot", targetNodeIdMVC:this.cursoredNodeIdMVC });
    },



    togleCollapsedStateOfCursoredNode : function() {
        this.togleCollapsedStateOfNode(this.cursoredNodeIdMVC);
    },

    togleCollapsedStateOfNode : function(idMVC) {
        this.backgroundport.postMessage({request:"request2bkg_invertCollapsedState", targetNodeIdMVC:idMVC });
    },

    isModalUiElementsActive :function(event) {
        var w_ =  event.target.ownerDocument.defaultView;
        return w_['modalEditPromptActive'] || w_['modalContextMenuActive'];
    },

    isNoteEditBoxActive :function(event) {
        var w_ =  event.target.ownerDocument.defaultView;
        return w_['modalEditPromptActive'] ;
    },

    setDragClipboardData : function(dataTransferObj, hierarchy) {

    },

    setDragClipboardData_fromHtmlStructure : function(dataTransfer, rowDom_hierarchyRoot) {
        try{





            let data = this.makeTransferableRepresentation_UriList_Html_TextMultiline_fromHtml(rowDom_hierarchyRoot);

            for (const [key, value] of Object.entries(data)) {
                dataTransfer.setData(key, value);
            }

            try {
            dataTransfer.setData( 'application/x-tabsoutliner-items', 
                                this.makeTransferableRepresentation_TabsOutlinerInterchangeFormat_fromHtml(rowDom_hierarchyRoot._ref_nodeModel));
            } catch(e) {
                console.warn("dataTransfer.setData( 'application/x-tabsoutliner-items' ) meantime expected to fail in View connected to background service worker");
            }

        } catch(e) {console.error(e)}


        dataTransfer.setData(this.instanceUnicalClipboardDataMimeType, rowDom_hierarchyRoot.id);

        this.comminicateCurrentlyDraggedIdMVCToAllViews(rowDom_hierarchyRoot.id);
    },

    onDragStartedInSomeView : function(response) {
        this.currentlyDragedIdMVC = response.currentlyDragedIdMVC;
    },

    comminicateCurrentlyDraggedIdMVCToAllViews : function(idMVC) {
        this.backgroundport.postMessage({request:"request2bkg_communicateDragStartDataToOtherViews", currentlyDragedIdMVC:idMVC });
    },

    serializeHierarchyAsJSO : function(hierarchy, serializeOpenNodesAsSaved) {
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
    },    

    makeTransferableRepresentation_TabsOutlinerInterchangeFormat_fromHtml : function(hierarchy) {
        return JSON.stringify(this.serializeHierarchyAsJSO(hierarchy, true ));
    },

    makeTransferableRepresentation_UriList_Html_TextMultiline_fromHtml : function(rowDom_hierarchyRoot) {

        var indent = "";
        var ONE_LEVEL_INDENT = "    ";

        let rdata = {
            'text/uri-list' : [],
            'text/html' : "",
            'text/plain' : ""
        };


        (function doRecursive_(rowDom) {
            let nodeModel = rowDom._ref_nodeModel;

            if( nodeModel.isLink ) {
                rdata['text/uri-list'].push(nodeModel.getHref());
                rdata['text/html']    += '<li><a href="'+nodeModel.getHref()+'">'+nodeModel.getNodeText()+'</a></li>';
                rdata['text/plain']   += indent + nodeModel.getNodeText()+' ('+nodeModel.getHref()+')';

            } else {
                rdata['text/html']    += '<li>'+nodeModel.getNodeText()+'</li>';
                rdata['text/plain']   += indent + nodeModel.getNodeText();
            }

            rdata['text/plain'] += '\n';

            let subnodesHTML = getLevelOneSubnodesRowDomElements(rowDom);
            if(subnodesHTML.length > 0) {
                rdata['text/html'] += '<ul>';
                indent += ONE_LEVEL_INDENT;

                subnodesHTML.forEach((subnodeHtmlTree) => doRecursive_(subnodeHtmlTree));

                rdata['text/html'] += '</ul>';
                indent = indent.slice(0, -ONE_LEVEL_INDENT.length);
            }

        })(rowDom_hierarchyRoot);

        rdata['text/uri-list'] = rdata['text/uri-list'][0] ?? '';

        return rdata;
    },

    cut : function(event) {
        if( this.isNoteEditBoxActive(event) ) return true;

        let cursoredRowDom = this.getRowDomAtCursor(); if(!cursoredRowDom) return;

        this.setDragClipboardData_fromHtmlStructure(event.clipboardData, cursoredRowDom );

        this.deleteCurrentHierarchy();
        event.clipboardData.clearData(this.instanceUnicalClipboardDataMimeType );


        event.stopPropagation();
        event.preventDefault();
    },

    copy : function(event) {
        if( this.isNoteEditBoxActive(event) ) return true;

        let cursoredRowDom = this.getRowDomAtCursor(); if(!cursoredRowDom) return;

        this.setDragClipboardData_fromHtmlStructure(event.clipboardData, cursoredRowDom );

        event.stopPropagation();
        event.preventDefault();
    },

    paste : function(event) {
        if( this.isNoteEditBoxActive(event) ) return true;

        let cursoredRowDom = this.getRowDomAtCursor(); if(!cursoredRowDom) return;

        var dropTarget = selectDropTarget(AS_LAST_SUBNODE, cursoredRowDom);

        this.performDrop( dropTarget, true, event.clipboardData );



        event.stopPropagation();
        event.preventDefault();
    },

    connectClipboardListeners : function(window_) {



        this.binded_paste = this.paste.bind(this);
        this.binded_copy = this.copy.bind(this);
        this.binded_cut = this.cut.bind(this);
        window_.addEventListener("paste", this.binded_paste);
        window_.addEventListener("copy", this.binded_copy);
        window_.addEventListener("cut", this.binded_cut);


    },


    deleteAllMembers : function(window_) {
        window_.removeEventListener("paste", this.binded_paste);
        window_.removeEventListener("copy", this.binded_copy);
        window_.removeEventListener("cut", this.binded_cut);
        this.binded_paste = null;
        this.binded_copy = null;
        this.binded_cut = null;

        this.activatePrompt = null;
        this.cursoredNodeRowDom = null;
        this.cursoredNodeidMVC = 0;
        this.treeTabIndex = null;
        this.dragedModelStorage = null;
        this.currentSessionRowDom = null;
        this.currentDragFeedbackHolder = null;
        this.dragFeedbackAsFirstChild = null;
        this.dragFeedbackAsSibling = null;
        this.dragFeedback = null;
        this.hoveringMenu.setOwner(null);
        this.hoveringMenu = null;
    },

    isRowDomCursored : function( rowDom ) {
        return rowDom.id == this.cursoredNodeIdMVC;
    },


    ICursorOwner_getNodeModelAtCursor : function() {
        var cursoredRowDom = this.getRowDomAtCursor();
        return !cursoredRowDom ? null : cursoredRowDom._ref_nodeModel;
    },

    getRowDomAtCursor : function() {
        return this.getRowDomByIdMVC(this.cursoredNodeIdMVC);
    },

    scrollIntoViewIfOutOfView_byShortestPath:function(element, window_) {
        var isAboveVisibleArea = element.offsetTop < window_.pageYOffset;
        var bottomMainPanelHeight = 70;
        var isBelowVisibleArea = element.offsetTop + element.offsetHeight > window_.pageYOffset + window_.innerHeight - this.bottomMainPanelHeight;
        var PADDING = 2;
        if(isAboveVisibleArea) window_.scrollTo(0, element.offsetTop - PADDING);
        if(isBelowVisibleArea) window_.scrollTo(0, element.offsetTop - window_.innerHeight + (element.offsetHeight + PADDING) + this.bottomMainPanelHeight);
    },

    removeCursorStyles: function(rowDom) {
        rowDom._ref_nodeTextWithAnchorDom.tabIndex = -1;
        rowDom.classList.remove(cursoredNodeCssClass);
        rowDom._ref_nodeTextWithAnchorDom.classList.remove(cursoredNodeCssClass);
    },

    setCursorToRowDomByIdMVC : function(idMVC, doNotScrollView) {
        this.setCursorToRowDom(this.getRowDomByIdMVC(idMVC));
    },

    setCursorToRowDom : 	function(rowDom, doNotScrollView) {
        if(!rowDom._ref_treeView) return;

        var oldCursoredRowDom = this.getRowDomByIdMVC(this.cursoredNodeIdMVC);
        if(oldCursoredRowDom)
            {this.removeCursorStyles(oldCursoredRowDom);}

        this.cursoredNodeIdMVC = rowDom.id;

        rowDom.classList.add(cursoredNodeCssClass);
        rowDom._ref_nodeTextWithAnchorDom.classList.add(cursoredNodeCssClass);
        rowDom._ref_nodeTextWithAnchorDom.tabIndex = this.treeTabIndex;

        if(!doNotScrollView) {
            this.scrollIntoViewIfOutOfView_byShortestPath(rowDom._ref_nodeTextWithAnchorDom, window);
            rowDom._ref_nodeTextWithAnchorDom.focus();
        }

    },


    deferred_clearDragFeedback : function() {
        var _this = this;
        window.clearTimeout( this.dragFeedbackDefferedDrawTimer );
        this.dragFeedbackDefferedDrawTimer = window.setTimeout( function() {_this.clearDragFeedback()} , 26);
    },

    deferred_showDragFeedback : function(rowDom, dropPosition) {
        var _this = this;
        window.clearTimeout( this.dragFeedbackDefferedDrawTimer );
        this.dragFeedbackDefferedDrawTimer = window.setTimeout( function() {_this.showDragFeedback(rowDom, dropPosition)} , 26);
    },

    clearDragFeedback : function() {
        this.currentDragFeedbackHolder = null;

        if(this.dragFeedback.parentNode) this.dragFeedback.parentNode.removeChild(this.dragFeedback);
    },

    showDragFeedback : function(rowDom, dropPosition) {
        if(dropPosition === AS_FIRST_SUBNODE)
            {this.showDragFeedback_asFirstSubnode(rowDom._ref_nodeTextWithAnchorDom);}
        else
            {this.showDragFeedback_asNextSibling(rowDom);}
    },

    showDragFeedback_asNextSibling : function(dragFeedBackHolder) {
       this._showDragFeedback(this.dragFeedbackAsSibling, dragFeedBackHolder)
    },

    showDragFeedback_asFirstSubnode : function(dragFeedBackHolder) {
        this._showDragFeedback(this.dragFeedbackAsFirstChild, dragFeedBackHolder, dragFeedBackHolder.offsetWidth);
    },

    _showDragFeedback : function(dragFeedback, dragFeedBackHolder, width) {
        this.clearHoveringMenu(null);

        if(this.currentDragFeedbackHolder === dragFeedBackHolder) return;

        this.currentDragFeedbackHolder = dragFeedBackHolder;

        if(this.dragFeedback !== dragFeedback)
            {this.clearDragFeedback();}

        this.dragFeedback = dragFeedback;
        if(this.dragFeedback.parentNode) this.dragFeedback.parentNode.removeChild(this.dragFeedback);

        var abspos = findAbsolutePosition(dragFeedBackHolder);


        if(width)
            {this.dragFeedback.style.width = width + 'px';}
        else
            {delete this.dragFeedback.style.width;}

        this.dragFeedback.style.height = dragFeedBackHolder.offsetHeight + 'px';
        this.dragFeedback.style.left = abspos.left + 'px';
        this.dragFeedback.style.top  = abspos.top + 'px';

        document.body.appendChild(this.dragFeedback);
    },



    showHoveringMenu : function(nodeRowDom) {
        if(this.hoveringMenu.getOwner === nodeRowDom) return;

        if(this.hoveringMenu.parentNode) this.hoveringMenu.parentNode.removeChild(this.hoveringMenu);

        this.hoveringMenu.setOwner(nodeRowDom);

        this.hoveringMenu.style.visibility="visible";

        nodeRowDom.insertBefore(this.hoveringMenu, nodeRowDom.firstChild);

    },

    updateHoveringMenu : function(nodeRowDom) {
        this.hoveringMenu.setOwner(null);
        this.showHoveringMenu(nodeRowDom);
    },


    clearHoveringMenu : function(ownerNodeView) {
        this.hoveringMenu.setOwner(null);

        this.hoveringMenu.style.visibility="hidden";
    },


    performDrop : function ( dropTarget, dropAsCopy, dataTransferContainer ) {




        function convertDataTransferToObject(dataTransferContainer) {
            return dataTransferContainer.types.reduce((r, type) => { r[type] = dataTransferContainer.getData(type); return r }, {});
        }


        this.backgroundport.postMessage({request:"request2bkg_performDrop",
            dataTransferContainer:convertDataTransferToObject(dataTransferContainer),
            instanceUnicalClipboardDataMimeType:this.instanceUnicalClipboardDataMimeType,
            dropTarget,
            dropAsCopy
        });
    },

    EOC:null
};


function makeSubnodesTableDom(window_, MVCDataTransferObject_subnodesList, treeView, isFullTreeBuild)
{
    var rTableDom = document.createElement("ul"); rTableDom.className = "subnodeslist";

    for( var i = 0; i < MVCDataTransferObject_subnodesList.length; i++)
        {rTableDom.appendChild( makeNodeRowDom( window_, MVCDataTransferObject_subnodesList[i], treeView, isFullTreeBuild) );}

    return rTableDom;
}

function consoleLogCallbackParameters(message, retvalue) {
    return function() {
        var a = [message];
        for(var i = 0; i < arguments.length; ++i)
            {a.push(arguments[i]);}

        console.log.apply(console, a);

        arguments[0].stopPropagation();
        if(retvalue) return retvalue;
    };
}

function RowDom_fromModel_requestScrollNodeToViewInAutoscrolledViews(forThisWindowOnly) {
    if(this.ownerDocument.defaultView.isAutoscrollView) {
        dispatchBubledCustomEvent(window, 'before_scroll_node_to_view');

        scrollIntoViewAnimated( this._ref_nodeTextWithAnchorDom );
    }
}


function RowDom_fromModel_removeCursorStyles(ICursorOwner) {
    if(ICursorOwner === this._ref_treeView) this._ref_treeView.removeCursorStyles(this);
}

function RowDom_fromModel_onNodeUpdated(modelDataCopy) {
    var isCursored = this.isUnderCursor();

    this.updateNodeCssClasses(modelDataCopy, isCursored);
    this._ref_nodeTextWithAnchorDom.updateNodeTitle(modelDataCopy, isCursored, false);
}


function RowDom_updateNodeAnchorImageAndCollapsedStatDom() {
    this._ref_nodeTextWithAnchorDom.updateNodeAnchorImageAndCollapsedStatDom(this.ownerDocument.defaultView, this._ref_nodeModel, this.isUnderCursor() );
}

function RowDom_updateNodeAnchorImageAndCollapsedStatDom_inAllParents(parentsUpdateData) {

    for(let rowDom = this; rowDom; rowDom = rowDom.parent) {
        if(rowDom._ref_nodeModel) rowDom._ref_nodeModel.updateSubnodesInfoForViewAfterChangesInSubnodes(parentsUpdateData[rowDom.id]);

        rowDom.updateNodeAnchorImageAndCollapsedStatDom();
    }
}

function isElementIsPresentInParentsPathRoot(testedElement, elemementToSearchInPathToRoot) {
    for(let e = testedElement; e; e = e.parent)
        {if(e == elemementToSearchInPathToRoot) return true;}

    return false;
}

function RowDom_fromModel_onSubnodesCollapsingStatusChanged(node_MVCDataTransferObject) {
    var nodeModel = new NodeModelMVCDataTransferObject(node_MVCDataTransferObject);

    this._ref_nodeModel = nodeModel;

    this.updateNodeAnchorImageAndCollapsedStatDom();

    this._ref_treeView.updateHoveringMenu(this);

    var subnodesDom = getSubnodesDom_makeIfNotPresent(this.ownerDocument.defaultView, this, nodeModel.subnodes, this._ref_treeView, false);
    if( this._ref_nodeModel.colapsed )
        {ShowHideCollapsingAnimator.doCollapsingAndRemove(                subnodesDom );}
    else
        {ShowHideCollapsingAnimator.doAppendIfNotPresentThenExpand( this, subnodesDom );}

    if( this._ref_nodeModel.colapsed )
        {if(isElementIsPresentInParentsPathRoot(this._ref_treeView.getRowDomAtCursor(), this))
            {this.setCursorHere();}}
}

function RowDom_fromModel_onBeforeReplaced_RememberCursor() {
    if( this.isUnderCursor()  )
        {this._ref_treeView._ref_tmp_needSetCursorOnReplacer = true;}
}
function RowDom_fromModel_onAfterReplaced_SetCursor() {
    if(this._ref_treeView._ref_tmp_needSetCursorOnReplacer) {
        this.setCursorHere();
        delete this._ref_treeView._ref_tmp_needSetCursorOnReplacer;
    }
}

function RowDom_isUnderCursor() {
    return this._ref_treeView.isRowDomCursored(this)
}

function RowDom_setCursorHere(doNotScrollView) {
    this._ref_treeView.setCursorToRowDom(this, doNotScrollView);
}

function getRowDomTypedParent(htmlNode) {
    var r = htmlNode.parentNode;
    while(r && !r._isRowDom) r = r.parentNode;
    return r;
}


function RowDom_fromModel_afterCopyPlacedDuringMove_TransferCursor() {
}

function RowDom_remove_ref_subnodesDom(rowDom) {
    if(rowDom._ref_subnodesDom && rowDom._ref_subnodesDom.parentElement)
        {rowDom._ref_subnodesDom.remove();}
    rowDom._ref_subnodesDom = null;
}

function createSubnodesListWithFirstSubnode(parentRowDom, newNode_MVCDataTransferObject) {
    RowDom_remove_ref_subnodesDom(parentRowDom);

    appendSubnodesDomIfSubnodesVisible(
        parentRowDom.ownerDocument.defaultView,
        parentRowDom,
        parentRowDom._ref_nodeModel.colapsed,
        [newNode_MVCDataTransferObject],
        parentRowDom._ref_treeView,
        false);
}

function RowDom_fromModel_onSubnodeInserted(newNode_MVCDataTransferObject, newNodeIndex, isInsertedInLastRow, isSubnodesWasEmptyBeforeInsert, parentsUpdateData) {
    var newNode_MVCDataTransferObject = new NodeModelMVCDataTransferObject(newNode_MVCDataTransferObject);

    if (isSubnodesWasEmptyBeforeInsert) { 
        createSubnodesListWithFirstSubnode(this, newNode_MVCDataTransferObject);
    } else if(this._ref_subnodesDom) {
        if(this._ref_nodeModel.colapsed) {
            RowDom_remove_ref_subnodesDom(this);
        } else {
            this._ref_subnodesDom.insertBefore( makeNodeRowDom(this.ownerDocument.defaultView, newNode_MVCDataTransferObject, this._ref_treeView, false),
                                                getChildElement(this._ref_subnodesDom, newNodeIndex));
        }
    } else {
        if(!this._ref_nodeModel.colapsed) {
            console.error("RowDom_fromModel_onSubnodeInserted, parent node was not empty or collapsed but dont have _ref_subnodesDom ");
        } else {
 ;
        }
    }

    if(newNode_MVCDataTransferObject.previousIdMVC == this._ref_treeView.cursoredNodeIdMVC) {
        let insertedRowDom = getNodeRowDomByIdMVC(newNode_MVCDataTransferObject.idMVC);
        if(insertedRowDom)
            {this._ref_treeView.setCursorToRowDom(insertedRowDom, false);}
    }


    this.updateNodeAnchorImageAndCollapsedStatDom_inAllParents(parentsUpdateData);

}

function RowDom_fromModel_onSubTreeDeleted( nodeToDeleteIdMVC, 
                                            isSubnodesListEmpty, 
                                            allNodesIdMVCsOfDeletedHierarchy, 
                                            nextCursorHolderInCaseCursoredElementsAffectedIdMVC, 
                                            parentsUpdateData) {

    var nodeToDelete = this._ref_treeView.getRowDomByIdMVC(nodeToDeleteIdMVC);
    let parentOfDeletedNode = this;

    removeNodeAndSetCursor(nodeToDelete, isSubnodesListEmpty, parentOfDeletedNode, parentsUpdateData, allNodesIdMVCsOfDeletedHierarchy, nextCursorHolderInCaseCursoredElementsAffectedIdMVC);
}

function RowDom_fromModel_onRemoveSubnodeAndPromoteItsSubnodessInPlace( nodeToDeleteIdMVC, 
                                                                        isSubnodesListEmpty, 
                                                                        allNodesIdMVCsOfDeletedHierarchy, 
                                                                        nextCursorHolderInCaseCursoredElementsAffectedIdMVC, 
                                                                        parentsUpdateData) {


    var nodeToDelete = this._ref_treeView.getRowDomByIdMVC(nodeToDeleteIdMVC);
    let parentOfDeletedNode = this;

    if(nodeToDelete) {
        let leveloneSubnodes = getLevelOneSubnodesRowDomElements(nodeToDelete);
        if(leveloneSubnodes)
            {leveloneSubnodes.forEach( (subnodeTree) => nodeToDelete.parentNode.insertBefore(subnodeTree, nodeToDelete) );}
    }

    removeNodeAndSetCursor(nodeToDelete, isSubnodesListEmpty, parentOfDeletedNode, parentsUpdateData, allNodesIdMVCsOfDeletedHierarchy, nextCursorHolderInCaseCursoredElementsAffectedIdMVC);
}

function removeNodeAndSetCursor(nodeToDelete, isSubnodesListEmpty, parentOfDeletedNode, parentsUpdateData, allNodesIdMVCsOfDeletedHierarchy, nextCursorHolderInCaseCursoredElementsAffectedIdMVC) {

    if(nodeToDelete) {
       nodeToDelete.remove();

        if(isSubnodesListEmpty)
            {RowDom_remove_ref_subnodesDom(nodeToDelete);}
    }

    parentOfDeletedNode.updateNodeAnchorImageAndCollapsedStatDom_inAllParents(parentsUpdateData);

    if(allNodesIdMVCsOfDeletedHierarchy.includes(parentOfDeletedNode._ref_treeView.cursoredNodeIdMVC) )
        {parentOfDeletedNode._ref_treeView.setCursorToRowDomByIdMVC(nextCursorHolderInCaseCursoredElementsAffectedIdMVC,false);}
}






function RowDom_fromModel_onProtectedOnCloseAndStatBlockUpdate(updateData) {
    this._ref_nodeModel.updateSubnodesInfoForViewAfterChangesInSubnodes(updateData);
    this.updateNodeAnchorImageAndCollapsedStatDom();
}

function RowDom_fromHtml_onAnchorClicked(event){
    this._ref_treeView.togleCollapsedStateOfNode(this.id);

    event.stopPropagation();
}

function RowDom_fromHtml_onHoveredMenuActionBtnClicked(event){
    this._ref_treeView.backgroundport.postMessage({request:"request2bkg_activateHoveringMenuActionOnNode", targetNodeIdMVC:this.id, actionId:event['detail'].actionId });

    event.stopPropagation();
}

function RowDom_fromHtml_onNodeTextWithAnchorDomHovered(event) {

    this._ref_treeView.showHoveringMenu(this);

    event.stopPropagation();
}

function RowDom_fromHtml_onNodeTextWithAnchorDomActivated(event) {
    this._ref_treeView.backgroundport.postMessage({request:"request2bkg_activateNode", targetNodeIdMVC:this.id, isAlternativeRestore:(event['detail'] && event['detail']['altKey']) });

    event.stopPropagation();
}

function RowDom_fromHtml_onNodeTextWithAnchorDomFocused(event) {
    if(!this.isUnderCursor())
        {this.setCursorHere();}

    event.stopPropagation();
}

function RowDom_updateNodeCssClasses(newNode_MVCDataTransferObject, isCursored) {
    var classes = "nodeTitleAndSubnodesContainer " + newNode_MVCDataTransferObject.titleCssClass + "NTASC NTASC-" + newNode_MVCDataTransferObject.titleBackgroundCssClass;
    if(newNode_MVCDataTransferObject.getNodeContentCssClass()) classes += " NCC-NTASC-" + newNode_MVCDataTransferObject.getNodeContentCssClass();
    if(isCursored) classes += " " + cursoredNodeCssClass;

    if(this.className != classes) this.className = classes;
}


function makeNodeRowDom(window_, newNode_MVCDataTransferObject, treeView, isFullTreeBuild)
{
    var rowDom = document.createElement("li");


    rowDom._ref_nodeModel = newNode_MVCDataTransferObject;
    rowDom._ref_treeView = treeView;
    rowDom.id = newNode_MVCDataTransferObject.idMVC;

    rowDom._isRowDom = true;

    rowDom.updateNodeAnchorImageAndCollapsedStatDom_inAllParents = RowDom_updateNodeAnchorImageAndCollapsedStatDom_inAllParents;
    rowDom.updateNodeAnchorImageAndCollapsedStatDom              = RowDom_updateNodeAnchorImageAndCollapsedStatDom;
    rowDom.isUnderCursor                                         = RowDom_isUnderCursor;
    rowDom.setCursorHere                                         = RowDom_setCursorHere;
    rowDom.updateNodeCssClasses                                  = RowDom_updateNodeCssClasses;

    var isCursored = rowDom.isUnderCursor();

    rowDom.updateNodeCssClasses(newNode_MVCDataTransferObject, isCursored);

    if(newNode_MVCDataTransferObject.marks.relicons.length > 0) rowDom.appendChild( makeRelLineWithIconsDom(window_, newNode_MVCDataTransferObject.marks.relicons) );

    rowDom._ref_nodeTextWithAnchorDom = makeNodeTextWithAnchorDom(window_, newNode_MVCDataTransferObject, treeView.isOneClickToActivateMode, isCursored, isFullTreeBuild);
    rowDom.appendChild( rowDom._ref_nodeTextWithAnchorDom );

    rowDom.addEventListener('node_expand_collapse_anchor_activated', RowDom_fromHtml_onAnchorClicked);
    rowDom.addEventListener('hovering_menu_action_btn_activated',    RowDom_fromHtml_onHoveredMenuActionBtnClicked);
    rowDom.addEventListener('node_hovered',                          RowDom_fromHtml_onNodeTextWithAnchorDomHovered);
    rowDom.addEventListener('node_activated',                        RowDom_fromHtml_onNodeTextWithAnchorDomActivated);
    rowDom.addEventListener('node_focused',                          RowDom_fromHtml_onNodeTextWithAnchorDomFocused);

    connectDragControllers( rowDom );

    appendSubnodesDomIfSubnodesVisible(window_, rowDom, newNode_MVCDataTransferObject.colapsed, newNode_MVCDataTransferObject.subnodes, rowDom._ref_treeView, isFullTreeBuild);



    rowDom['fromModel_removeCursorStyles']                                     = RowDom_fromModel_removeCursorStyles;

    rowDom['fromModel_requestScrollNodeToViewInAutoscrolledViews']             = RowDom_fromModel_requestScrollNodeToViewInAutoscrolledViews;
    rowDom['fromModel_onNodeUpdated']                                          = RowDom_fromModel_onNodeUpdated;
    rowDom['fromModel_onSubnodesCollapsingStatusChanged']                      = RowDom_fromModel_onSubnodesCollapsingStatusChanged;
    rowDom['fromModel_onSubnodeInserted']                                      = RowDom_fromModel_onSubnodeInserted;
    rowDom['fromModel_onSubTreeDeleted']                                       = RowDom_fromModel_onSubTreeDeleted;
    rowDom['fromModel_onProtectedOnCloseAndStatBlockUpdate']                   = RowDom_fromModel_onProtectedOnCloseAndStatBlockUpdate;

    rowDom['fromModel_onBeforeReplaced_RememberCursor']                        = RowDom_fromModel_onBeforeReplaced_RememberCursor;
    rowDom['fromModel_onAfterReplaced_SetCursor']                              = RowDom_fromModel_onAfterReplaced_SetCursor;
    rowDom['fromModel_onRemoveSubnodeAndPromoteItsSubnodessInPlace']           = RowDom_fromModel_onRemoveSubnodeAndPromoteItsSubnodessInPlace;


    return rowDom;
}

function getChildElement(ancestorElement, index) {
    return (ancestorElement.childNodes.length > index)? ancestorElement.childNodes[index] : null;
}

function filterOutFavIconsInHtml(htmlText)
{
    return htmlText.replace(/<img[^>]*>/g, '');
}

function getOwnPositionInParentRowDomSubnodes(rowDom) {
    let parentSubnodeRowDomElements = [...getLevelOneSubnodesRowDomElements(getParentRowDom(rowDom))];
    return parentSubnodeRowDomElements.indexOf(rowDom);
}

function getLevelOneSubnodesRowDomElements(rowDom) {
    return rowDom.querySelectorAll(`#${rowDom.id} > ul > li`);
}

function getParentRowDom(rowDom) {
    do {
        rowDom = rowDom.parentNode;
    } while(rowDom && !rowDom._isRowDom);

    return (rowDom && rowDom._isRowDom) ? rowDom : null;

}

function findPrevSibling_RowDom(rowDom) {
    var parent = getParentRowDom(rowDom);
    if(!parent) return null;

    let parentSubnodeRowDomElements = [...getLevelOneSubnodesRowDomElements(parent)];
    var ourIndex = parentSubnodeRowDomElements.indexOf(rowDom);

    if(ourIndex === 0) {
        return null;
    } 
        return parentSubnodeRowDomElements[ourIndex-1];
    

}

function findPrevSibling_ifAbsent_parent_RowDom(rowDom) {
    var r = findPrevSibling_RowDom(rowDom);
    if(!r)
        {return getParentRowDom(rowDom);}
    return r;
}

function findNextSibling_ifAbsent_anyParentsNextSibling_RowDom(rowDom) {
    var parent = getParentRowDom(rowDom);
    if(!parent) return null;

    let parentSubnodeRowDomElements = [...getLevelOneSubnodesRowDomElements(parent)];
    var ourIndex = parentSubnodeRowDomElements.indexOf(rowDom);

    if((ourIndex + 1) < parentSubnodeRowDomElements.length)
        {return parentSubnodeRowDomElements[ourIndex + 1];}
    return findNextSibling_ifAbsent_anyParentsNextSibling_RowDom(parent);
}

var AS_FIRST_SUBNODE = "DROP_AS_FIRST_SUBNODE";
var AS_LAST_SUBNODE  = "AS_LAST_SUBNODE";
var AS_PREV_SIBLING  = "AS_PREV_SIBLING";
var AS_NEXT_SIBLING  = "AS_NEXT_SIBLING";


function selectDropTarget(dropPosition, hoveredRowDom) {
    var r = {};

    if        (dropPosition === AS_FIRST_SUBNODE) {
        r.containerIdMVC = hoveredRowDom.id;
        r.position       = 0;
    } else if (dropPosition === AS_LAST_SUBNODE) {
        r.containerIdMVC = hoveredRowDom.id;
        r.position       = -1;
    } else if (dropPosition === AS_PREV_SIBLING) {
        r.containerIdMVC = getParentRowDomIdOrNull(hoveredRowDom);
        r.position       = getOwnPositionInParentRowDomSubnodes(hoveredRowDom);
    } else {
        r.containerIdMVC = getParentRowDomIdOrNull(hoveredRowDom);
        r.position       = getOwnPositionInParentRowDomSubnodes(hoveredRowDom) + 1;
    }

    return r;
}

function isDropAllowed(dropTarget, dropedNodeModelIdMVC) {
    if(!dropedNodeModelIdMVC) return false;

    function isSameNodeOrPresentInPathToRoot(dropTargetContainerIdMVC, dropedNodeModelIdMVC) {
        for(var testnode = getNodeRowDomByIdMVC(dropTargetContainerIdMVC); testnode; testnode = testnode.parentNode )
            {if(testnode.id === dropedNodeModelIdMVC) return true;}
        return false;
    }

    if(!dropTarget) return false;

    if( isSameNodeOrPresentInPathToRoot(dropTarget.containerIdMVC, dropedNodeModelIdMVC) ) return false;

    return true;
}

function getParentRowDomIdOrNull(hoveredRowDom) {
    var parentRowDom = getParentRowDom(hoveredRowDom);

    return parentRowDom != null ? parentRowDom.id : null;
}



function isUrlStartWithValidSchema(url) {
    return /^[A-z0-9-.+]+:\S/.test(url);
}

function isElementPresentInPathFromTo(element, from, to) {
    for(var i = from; i && i != to; i = i.parentNode)
        {if(i == element)
            {return true;}}

    return false;
}

function connectDragControllers( rowDom )
{




    rowDom.selectDragAndDropCursor = DD_selectDragAndDropCursor;

    rowDom._ref_treeView.onDragEnterReturnValueCasheForOnDragOver = true;

    rowDom.ondragstart   = DD_ondragstart;
    rowDom.ondragend     = DD_ondragend;
    rowDom.ondragover    = DD_ondragover;

    rowDom.ondragenter   = DD_ondragenter;
    rowDom.ondrop        = DD_ondrop;
}

var TO_DD_HTML_INTERCHANGE_BEG = '<!--tabsoutlinerdata:begin';
var TO_DD_HTML_INTERCHANGE_END = 'tabsoutlinerdata:end-->';

function DD_ondragstart(event) {
    console.log("DD_ondragstart");

    event.stopPropagation();



    this._ref_treeView.setDragClipboardData_fromHtmlStructure(event.dataTransfer, this);




    if(this.getBoundingClientRect().height > 1000) {
        try{
        var treeIcon = document.getElementsByClassName('session_favicon')[0];
        event.dataTransfer.setDragImage(treeIcon, 16, 16);
        } catch(e) {console.error('Error during setting DragImage - session_favicon not found in a document',e)}
    } else  {
        event.dataTransfer.setDragImage(this, 28, 20);
    }

    return true;
}

function DD_ondrag(event) {
    event.stopPropagation();
}

function DD_ondragleave(event) {
    event.stopPropagation();

    this._ref_treeView.clearDragFeedback();
    return false;
}

function DD_ondragend(event) {

    event.stopPropagation();

    this._ref_treeView.clearDragFeedback();
}

function DD_selectDragAndDropCursor(event)
{

    var isCopyDrag = event.ctrlKey || event.altKey;

    if(isCopyDrag ) {
        event.dataTransfer.dropEffect = 'copy';
    } else {
        event.dataTransfer.dropEffect = 'move';

        if(event.dataTransfer.effectAllowed == 'copyLink') event.dataTransfer.dropEffect = 'link';
        if(event.dataTransfer.effectAllowed ==     'copy') event.dataTransfer.dropEffect = 'copy';
        if(event.dataTransfer.effectAllowed ==     'link') event.dataTransfer.dropEffect = 'link';
    }
}

function DD_ondragover(event) {
    event.stopPropagation();


    if(this._ref_treeView.onDragEnterReturnValueCasheForOnDragOver) {
        event.dataTransfer.dropEffect = 'none';
        event.preventDefault();

        return true;
    } 
        this.selectDragAndDropCursor(event);

        return false;
    

}

function selectDropPosition_AS_FIRST_SUBNODE_or_AS_NEXT_SIBLING(rowDom, event) {
    var dropPosition = isElementPresentInPathFromTo( rowDom._ref_nodeTextWithAnchorDom, event.srcElement, rowDom ) ? AS_FIRST_SUBNODE : AS_NEXT_SIBLING;


    return dropPosition;
}


function DD_ondragenter(event) {
    event.stopPropagation();

    var dropPosition = selectDropPosition_AS_FIRST_SUBNODE_or_AS_NEXT_SIBLING(this, event);



    let isDropHereAllowed = processDragDataStore( event.dataTransfer,  this._ref_treeView.instanceUnicalClipboardDataMimeType,



        (event) => isDropAllowed( selectDropTarget(dropPosition, this), this._ref_treeView.currentlyDragedIdMVC ),
        (event) => true,

        (event) => true,
        (event) => true,

        (event) => true,
        (event) => true,

        (event) => false
    );


    if(!isDropHereAllowed) {

        event.dataTransfer.dropEffect = 'none';
        event.preventDefault();

        this._ref_treeView.deferred_clearDragFeedback();

        return this._ref_treeView.onDragEnterReturnValueCasheForOnDragOver = true;
    } 
        this.selectDragAndDropCursor(event);

        this._ref_treeView.deferred_showDragFeedback(this, dropPosition);

        return this._ref_treeView.onDragEnterReturnValueCasheForOnDragOver = false;
    
}

function DD_ondrop(event) {
    event.stopPropagation();


    this._ref_treeView.clearDragFeedback();

    var dropPosition =  selectDropPosition_AS_FIRST_SUBNODE_or_AS_NEXT_SIBLING(this, event);

    var dropAsCopy = event.ctrlKey || event.altKey;
    var dropTarget = selectDropTarget(dropPosition, this);

    this._ref_treeView.performDrop( dropTarget, dropAsCopy, event.dataTransfer );

    return false;
}

function appendSubnodesDomIfSubnodesVisible(window_, rowDom, isCollapsed, MVCDataTransferObject_subnodesList, treeView, isFullTreeBuild)
{
    if(!isCollapsed && MVCDataTransferObject_subnodesList.length > 0) {
        rowDom.appendChild( getSubnodesDom_makeIfNotPresent(window_, rowDom, MVCDataTransferObject_subnodesList, treeView, isFullTreeBuild) );
    }
}

function getSubnodesDom_makeIfNotPresent(window_, rowDom, MVCDataTransferObject_subnodesList, treeView, isFullTreeBuild)
{
    if( !rowDom._ref_subnodesDom )
        {rowDom._ref_subnodesDom = makeSubnodesTableDom(window_, MVCDataTransferObject_subnodesList, treeView, isFullTreeBuild);}

    return rowDom._ref_subnodesDom;
}

var simpleShowHideCollapsing = {
    doCollapsingAndRemove          :  function (animatedelem)         { animatedelem.parentNode.removeChild( animatedelem ); },
    doAppendIfNotPresentThenExpand :  function (parent, animatedelem) { parent.appendChild( animatedelem ); }
};

var animatedShowHideCollapsing = {
    doCollapsingAndRemove          :  animateCollapseThenRemove,
    doAppendIfNotPresentThenExpand :  addIfNotPresentAndAnimateExpand
};
var ShowHideCollapsingAnimator = animatedShowHideCollapsing;





