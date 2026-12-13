"use strict"

class NodeModelMVCDataTransferObject {
    constructor(node) {
        this.id = node.idMVC;

        this.idMVC = node.idMVC;
        this.previousIdMVC = node.previousIdMVC;


        this.colapsed               = node.colapsed;

        this.subnodes = [];

        if(!node.colapsed)
            {node.subnodes.forEach( nodeModel => this.subnodes.push(new NodeModelMVCDataTransferObject(nodeModel)) );}

        this.isLink                 = node.isLink;
        this.titleCssClass          = node.titleCssClass;
        this.titleBackgroundCssClass= node.titleBackgroundCssClass;
        this.additionalTextCss      = node.additionalTextCss;

        this.needFaviconAndTextHelperContainer = node.needFaviconAndTextHelperContainer;

        this.marks = {relicons:[]};

        if('getHoveringMenuActions' in node) {
            this._getCustomTitle              = node.getCustomTitle();
            this._hoveringMenuActions         = node.getHoveringMenuActions();
            this._countSubnodesStatsBlockData = node.countSubnodesStatsBlockData();
            this._getIcon                     = node.getIcon();
            this._getIconForHtmlExport        = node.getIconForHtmlExport();
            this._getTooltipText              = node.getTooltipText();
            this._getHref                     = node.getHref();
            this._getNodeText                 = node.getNodeText();
            this._isSelectedTab               = node.isSelectedTab();
            this._isFocusedWindow             = node.isFocusedWindow();
            this._isProtectedFromGoneOnClose  = node.isProtectedFromGoneOnClose();
            this._getNodeContentCssClass      = node.getNodeContentCssClass();
            this._getNodeTextCustomStyle      = node.getNodeTextCustomStyle();
            this._isSubnodesPresent           = node.isSubnodesPresent();
        } else {
            this._getCustomTitle              = node._getCustomTitle;
            this._hoveringMenuActions         = node._hoveringMenuActions;
            this._countSubnodesStatsBlockData = node._countSubnodesStatsBlockData;
            this._getIcon                     = node._getIcon;
            this._getIconForHtmlExport        = node._getIconForHtmlExport;
            this._getTooltipText              = node._getTooltipText;
            this._getHref                     = node._getHref;
            this._getNodeText                 = node._getNodeText;
            this._isSelectedTab               = node._isSelectedTab;
            this._isFocusedWindow             = node._isFocusedWindow;
            this._isProtectedFromGoneOnClose  = node._isProtectedFromGoneOnClose;
            this._getNodeContentCssClass      = node._getNodeContentCssClass;
            this._getNodeTextCustomStyle      = node._getNodeTextCustomStyle;
            this._isSubnodesPresent           = node._isSubnodesPresent;

        }
    }

    getNodeContentCssClass()        { return this._nodeContentCssClass   }
    getHoveringMenuActions()        { return this._hoveringMenuActions  }
    countSubnodesStatsBlockData()   { return this._countSubnodesStatsBlockData }
    getIcon()                       { return this._getIcon }
    getIconForHtmlExport()          { return this._getIconForHtmlExport }
    getTooltipText()                { return this._getTooltipText }
    getHref()                       { return this._getHref }
    getCustomTitle()                { return this._getCustomTitle }
    getNodeText()                   { return this._getNodeText }
    isSelectedTab()                 { return this._isSelectedTab }
    isFocusedWindow()               { return this._isFocusedWindow }
    isProtectedFromGoneOnClose()    { return this._isProtectedFromGoneOnClose }
    getNodeContentCssClass()        { return this._getNodeContentCssClass }
    getNodeTextCustomStyle()        { return this._getNodeTextCustomStyle }
    isSubnodesPresent()             { return this._isSubnodesPresent }

    updateSubnodesInfoForViewAfterChangesInSubnodes(parentUpdateData) {
        this._isSubnodesPresent           = parentUpdateData.isSubnodesPresent;
        this.colapsed                     = parentUpdateData.isCollapsed;
        this._countSubnodesStatsBlockData = parentUpdateData.subnodesStatBlock;
        this._isProtectedFromGoneOnClose  = parentUpdateData.isProtectedFromGoneOnClose;

        this.titleCssClass           = parentUpdateData.titleCssClass;
        this.titleBackgroundCssClass = parentUpdateData.titleBackgroundCssClass;
        this._isSelectedTab          = parentUpdateData._isSelectedTab;
        this._isFocusedWindow        = parentUpdateData._isFocusedWindow;
        this._getNodeContentCssClass = parentUpdateData._getNodeContentCssClass;
    }
}
function getItemFromDragDataStoreByMimeType(dataTransfer, mimeType) {
    var items = dataTransfer['items'];
    if(items)
        {for(var i = 0; i < items.length; ++i)
            {if (items[i]['type'] == mimeType)
                {return items[i];}}}

    return null;
}


function processDragDataStore(dataTransferContainer,
                                instanceUnicalClipboardDataMimeType,
                                handleThisInstanceMimeType,
                                handleTabsOutlinerActionLinkMimeType,
                                handleXTabsOutlinerItemsMimeType,
                                handleUriListMimeType,
                                handleTextPlainMimeType,
                                handleTextHtmlMimeType,
                                handleNoSuitableMimeType) {

    var r;

    if(        getItemFromDragDataStoreByMimeType(dataTransferContainer, instanceUnicalClipboardDataMimeType) ) {
        r = handleThisInstanceMimeType(dataTransferContainer);
    } else if( getItemFromDragDataStoreByMimeType(dataTransferContainer, 'application/x-tabsoutliner-actionlink') ) {
        r = handleTabsOutlinerActionLinkMimeType(dataTransferContainer);
    } else if( getItemFromDragDataStoreByMimeType(dataTransferContainer, 'application/x-tabsoutliner-items') ) {
        r = handleXTabsOutlinerItemsMimeType(dataTransferContainer);
    } else if( getItemFromDragDataStoreByMimeType(dataTransferContainer, 'text/uri-list') ) {
        r = handleUriListMimeType(dataTransferContainer);
    } else if( getItemFromDragDataStoreByMimeType(dataTransferContainer, 'text/plain') ) {
        r = handleTextPlainMimeType(dataTransferContainer);
    } else if( getItemFromDragDataStoreByMimeType(dataTransferContainer, 'text/html') ) {
        r = handleTextHtmlMimeType(dataTransferContainer);
    } else {
        r = handleNoSuitableMimeType(dataTransferContainer);
    }

    return r;
}


function makeDragModelFromJson( jsonDataObj, treeModel ) {
    try {
        var actionLinkModelParent =  treeModel[ jsonDataObj['type'] ]();

        if(jsonDataObj['title'] || jsonDataObj['url']) {
            var data = {};
            if(jsonDataObj['title']) data['title'] = jsonDataObj['title'];
            if(jsonDataObj['url'])   data['url']   = jsonDataObj['url'];
            actionLinkModelParent.setDataForNodeConstructor(data);
        }

        if(jsonDataObj['subnodes']) {jsonDataObj['subnodes'].forEach( function(jsonDataSubnodeObj) {
            actionLinkModelParent.subnodes.push( makeDragModelFromJson(jsonDataSubnodeObj, treeModel) );
        } );}

        return actionLinkModelParent;
    } catch(e) {
        console.error('MakeDragModelFromJson json interchange format parse error', e);
        var errorNote =  treeModel[ 'textline_' ]();
        errorNote.setDataForNodeConstructor("#?????#");

        return errorNote;
    }
}

function makeDragModelFromUriList(dragedUriList, linkText, treeModel) {
    var actionLinkModel = treeModel[ 'link_' ]();
    actionLinkModel.setDataForNodeConstructor({'url':dragedUriList, 'title':linkText});
    return actionLinkModel;
}

function makeDragModelFromText(dragedTextPlain, treeModel) {
    var actionLinkModel = treeModel[ 'textline_' ]();
    actionLinkModel.setDataForNodeConstructor({'title': dragedTextPlain.substring(0,1024) });
    return actionLinkModel;
}

function makeDragModelFromUriListMimeType(dataTransferContainer, treeModel) {
    let dragedModel;

    var url = dataTransferContainer.getData('text/uri-list');
    var title = url;
    try {
        var realTitle = dataTransferContainer.getData('text/html').match(/<a[^\b>]+>(.+)[<]\/a>/)[1];
        if(realTitle) title = realTitle;
    } catch(e) {}

    if(url === title && !isUrlStartWithValidSchema(url)) {
        var plaint_text_title = dataTransferContainer.getData('text/plain');
        if(plaint_text_title) title = plaint_text_title;
        dragedModel = makeDragModelFromText( title, treeModel );
    } else {
        dragedModel = makeDragModelFromUriList( url, title, treeModel );
    }

    return dragedModel;

}

function makeDragModelFromTextHtmlMimeType(dataTransferContainer, treeModel) {
    let dragedModel;


    var htmlData = dataTransferContainer.getData('text/html');
    if( htmlData.indexOf(TO_DD_HTML_INTERCHANGE_BEG) == 0 && htmlData.indexOf(TO_DD_HTML_INTERCHANGE_END) > 0) {
        try {
            var jsonHierarchyData = JSON.parse( htmlData.substring(TO_DD_HTML_INTERCHANGE_BEG.length, htmlData.indexOf(TO_DD_HTML_INTERCHANGE_END)) );
            dragedModel = makeDragModelFromJson( jsonHierarchyData, treeModel );
        } catch (e) { console.warn("WARNING prepareDragedModel - error during parsing tabsoutlinerdata embeded in interwindow dataTransfer html", e); }

    } else {
        dragedModel = makeDragModelFromText( htmlData, treeModel );
    }

    return dragedModel;
}




function prepareDragedModel(dataTransferContainer, instanceUnicalClipboardDataMimeType, treeModel) {



    return processDragDataStore(dataTransferContainer, instanceUnicalClipboardDataMimeType,
        (dataTransferContainer) => treeModel.findNodeByIdMVC(dataTransferContainer.getData(instanceUnicalClipboardDataMimeType) ),
        (dataTransferContainer) => treeModel[ dataTransferContainer.getData("application/x-tabsoutliner-actionlink") ](),

        (dataTransferContainer) => treeModel.createHierarchyFromTabsOutlinerInterchangeFormat( dataTransferContainer.getData("application/x-tabsoutliner-items") ),
        (dataTransferContainer) => makeDragModelFromUriListMimeType(dataTransferContainer, treeModel),

        (dataTransferContainer) => makeDragModelFromText( dataTransferContainer.getData('text/plain'), treeModel ),
        (dataTransferContainer) => makeDragModelFromTextHtmlMimeType(dataTransferContainer, treeModel ),

        (dataTransferContainer) => null,

    )
}