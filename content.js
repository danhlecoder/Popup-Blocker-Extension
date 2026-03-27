const blockState = {
  enabled: true,
  domains: [],
};

let blockStateReady = false;

function incrementBlockedCount() {
  chrome.storage.local.get(["count"], (data) => {
    const count = (data.count || 0) + 1;
    chrome.storage.local.set({ count });
  });
}

function loadBlockState() {
  chrome.storage.sync.get(["enabled", "domains"], (data) => {
    blockState.enabled = data.enabled ?? true;
    blockState.domains = Array.isArray(data.domains) ? data.domains : [];
    blockStateReady = true;
  });
}

function shouldBlockNow() {
  if (!blockState.enabled) return false;
  // If we haven't loaded config yet, block temporarily to avoid missing early popups.
  if (!blockStateReady) return true;
  const currentHost = location.hostname;
  return blockState.domains.some((domain) => currentHost.includes(domain));
}

loadBlockState();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return;

  if (changes.enabled) {
    blockState.enabled = changes.enabled.newValue ?? true;
  }

  if (changes.domains) {
    blockState.domains = Array.isArray(changes.domains.newValue)
      ? changes.domains.newValue
      : [];
  }
});

// Block popup synchronously to avoid async race condition.
const originalOpen = window.open;
window.open = function (...args) {
  if (shouldBlockNow()) {
    incrementBlockedCount();
    return null;
  }
  return originalOpen.apply(window, args);
};

// Block links opening new tabs/windows.
document.addEventListener(
  "click",
  function (e) {
    const el = e.target.closest("a");
    if (!el) return;

    if (shouldBlockNow() && el.target === "_blank") {
      e.preventDefault();
      e.stopImmediatePropagation();
      incrementBlockedCount();
    }
  },
  true
);
