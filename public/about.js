var extensionVersionEl = document.getElementById('extensionVersionString');
if (extensionVersionEl) {
    extensionVersionEl.innerText = chrome.runtime.getManifest().version;
}

document.documentElement.classList.toggle('light', !!localStorage['experimentalLightBackground']);

