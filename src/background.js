// Service worker: records when each tab was last active so the
// "close inactive tabs" action works even after a browser restart.
import { loadActivityMap, saveActivityMap } from './storage.js';

let chain = Promise.resolve();

// Run updates one at a time so events never overwrite each other.
function enqueue(task) {
  chain = chain.then(task).catch((err) => console.warn('Tabby:', err));
  return chain;
}

function record(tabId, timestamp = Date.now()) {
  if (typeof tabId !== 'number' || tabId < 0) return Promise.resolve();
  return enqueue(async () => {
    const map = await loadActivityMap(chrome);
    map[String(tabId)] = timestamp;
    await saveActivityMap(map, chrome);
  });
}

function seedOpenTabs() {
  return enqueue(async () => {
    const tabs = await chrome.tabs.query({});
    const map = await loadActivityMap(chrome);
    const next = {};
    for (const tab of tabs) {
      const existing = map[String(tab.id)] || 0;
      // Keep the older real timestamp. Use "now" only when nothing is known.
      next[String(tab.id)] = Math.max(existing, tab.lastAccessed || 0) || Date.now();
    }
    await saveActivityMap(next, chrome);
  });
}

chrome.runtime.onInstalled.addListener(() => seedOpenTabs());
chrome.runtime.onStartup.addListener(() => seedOpenTabs());

chrome.tabs.onActivated.addListener(({ tabId }) => record(tabId));
chrome.tabs.onCreated.addListener((tab) => record(tab.id, tab.lastAccessed || Date.now()));
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.status === 'complete') record(tabId);
});
chrome.tabs.onRemoved.addListener((tabId) =>
  enqueue(async () => {
    const map = await loadActivityMap(chrome);
    if (String(tabId) in map) {
      delete map[String(tabId)];
      await saveActivityMap(map, chrome);
    }
  }),
);
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    if (tab) record(tab.id);
  } catch {
    // The window may have closed. Ignore.
  }
});
