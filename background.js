// Count lives in local storage and is reset on browser startup/install.
// This approximates "reset after power off" while keeping the value reliable for MV3 service worker.
function incrementBlockedCount() {
  chrome.storage.local.get(["count"], (data) => {
    const count = (data.count || 0) + 1;
    chrome.storage.local.set({ count });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ count: 0 });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.set({ count: 0 });
});

function shouldBlockByUrl(url, domains) {
  return domains.some((domain) => url.includes(domain));
}

// chặn tab mới mở
chrome.tabs.onCreated.addListener((tab) => {
  chrome.storage.sync.get(["enabled", "domains"], (data) => {
    const enabled = data.enabled ?? true;
    if (!enabled) return;

    const domains = data.domains || [];
    const url = tab.pendingUrl || tab.url || "";
    const matchedByNewUrl = shouldBlockByUrl(url, domains);

    if (matchedByNewUrl) {
      if (tab.id) chrome.tabs.remove(tab.id);
      incrementBlockedCount();
      return;
    }

    if (!tab.openerTabId) return;

    chrome.tabs.get(tab.openerTabId, (openerTab) => {
      if (chrome.runtime.lastError) return;
      const openerUrl = openerTab?.url || openerTab?.pendingUrl || "";
      const matchedByOpener = shouldBlockByUrl(openerUrl, domains);
      if (!matchedByOpener) return;

      if (tab.id) chrome.tabs.remove(tab.id);
      incrementBlockedCount();
    });
  });
});
