// Service worker: first-run setup, keeps redirect rulesets in sync with settings,
// and is the single writer of the local counter.
importScripts("lib/ns.js", "lib/settings.js", "lib/counter.js", "lib/rulesets.js");

const store = chrome.storage.local;

async function applyRulesets() {
  const s = await AIOFF.settings.load(store);
  await chrome.declarativeNetRequest.updateEnabledRulesets(AIOFF.rulesets.rulesetsFor(s));
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    await AIOFF.settings.save(store, {});
    chrome.tabs.create({ url: chrome.runtime.getURL("welcome/welcome.html") });
  }
  await applyRulesets();
});

chrome.runtime.onStartup.addListener(applyRulesets);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[AIOFF.settings.KEY]) applyRulesets();
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg && msg.type === "count") AIOFF.counter.addCount(store, msg.kind, msg.n);
});
