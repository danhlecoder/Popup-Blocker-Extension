const toggle = document.getElementById("toggle");
const domainInput = document.getElementById("domain");
const addBtn = document.getElementById("add");
const list = document.getElementById("list");
const countEl = document.getElementById("count");

const githubLink = document.getElementById("github-link");
if (githubLink) {
  githubLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: githubLink.href });
  });
}

function load() {
  chrome.storage.sync.get(["enabled", "domains"], (data) => {
    chrome.storage.local.get(["count"], (local) => {
      toggle.checked = data.enabled ?? true;
      countEl.innerText = local.count ?? 0;

      list.innerHTML = "";

      (data.domains || []).forEach((d, i) => {
        const li = document.createElement("li");

        const text = document.createElement("span");
        text.textContent = d;

        const remove = document.createElement("span");
        remove.textContent = "✕";
        remove.className = "remove";
        remove.onclick = () => removeDomain(i);

        li.appendChild(text);
        li.appendChild(remove);
        list.appendChild(li);
      });
    });
  });
}

// Listen storage changes for the "local" area (reset on browser startup/install).
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (!changes.count) return;
  countEl.innerText = changes.count.newValue ?? 0;
});

chrome.storage.sync.onChanged.addListener((changes) => {
  if (changes.enabled || changes.domains) {
    load();
  }
});

toggle.addEventListener("change", () => {
  chrome.storage.sync.set({ enabled: toggle.checked });
});

addBtn.addEventListener("click", () => {
  const domain = domainInput.value.trim();
  if (!domain) return;

  chrome.storage.sync.get(["domains"], (data) => {
    let domains = data.domains || [];

    if (!domains.includes(domain)) {
      domains.push(domain);
      chrome.storage.sync.set({ domains }, load);
    }
  });

  domainInput.value = "";
});

function removeDomain(index) {
  chrome.storage.sync.get(["domains"], (data) => {
    let domains = data.domains || [];
    domains.splice(index, 1);
    chrome.storage.sync.set({ domains }, load);
  });
}

load();
