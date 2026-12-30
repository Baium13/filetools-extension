/* FileTools extension — service worker.
 * Adds a right-click menu on images that opens the full online tool.
 * No network requests are made by this worker; it only opens a tab. */
'use strict';

var MENU_ID = 'filetools-compress-image';
var TOOL_URL = 'https://filetools.duckdns.org/compress-image-to-kb/';

chrome.runtime.onInstalled.addListener(function () {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Compress this image with FileTools',
    contexts: ['image']
  });
});

chrome.contextMenus.onClicked.addListener(function (info) {
  if (info.menuItemId === MENU_ID) {
    chrome.tabs.create({ url: TOOL_URL });
  }
});
