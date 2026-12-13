export default defineBackground(() => {
  importScripts("background_v3.js");

  if (import.meta.env.DEV) {
    chrome.runtime.onInstalled.addListener(() => { (globalThis as typeof globalThis & { openTabsOutlinerMainView: () => void }).openTabsOutlinerMainView(); },
    );
  }
});
