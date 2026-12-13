"use strict";

var activateEnterLicenseKeyDialog = document.getElementById('manualyEnterProKeyDialog')
    ? initEnterLicenseKeyDialog(window)
    : function() {};
var activateBeforeIdentityAccessExplanationDialog = document.getElementById('buyBeforeIdentityAccessDialog')
    ? initBuyLicenseKeyDialog_beforeIdentityAccess(window)
    : function() {};




function initBuyLicenseKeyDialog_beforeIdentityAccess(window_) {
    return initModalDialog_(window_, 'buyBeforeIdentityAccessDialog');
}


function initEnterLicenseKeyDialog(window_, modalPromtId) {
    return initModalDialog_(window_, 'manualyEnterProKeyDialog');
}