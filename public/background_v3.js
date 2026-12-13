"use strict";

console.log('BACKGROUND_V3.JS STARTED');

chrome.runtime.onStartup.addListener( () => {
  console.log(`onStartup() BACKGROUND_V3.JS `);
});
chrome.runtime.onInstalled.addListener( () => {
    console.log(`onInstalled() BACKGROUND_V3.JS `);
});
chrome.runtime.onRestartRequired.addListener( () => {
    console.log(`onRestartRequired() BACKGROUND_V3.JS `);
});
chrome.runtime.onSuspend.addListener( () => {
    console.log(`onSuspend() BACKGROUND_V3.JS `);
});



importScripts(   "crypto_utils.js" );
importScripts(   "libs/classinheritance.js" );
importScripts(   "tree/js/modelviewcomunication.js" );

importScripts(   "tree/js/dboperations.js" );
importScripts(   "tree/js/treemodel.js" );

importScripts(   "signaturevalidator.js" );
importScripts(   "background-main.js" );
importScripts(   "backup/background-backup.js" );




