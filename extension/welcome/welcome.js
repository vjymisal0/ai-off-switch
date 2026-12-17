// Welcome page, opened once on install: live switches, Chrome's own AI settings,
// the trust promise, and an optional email sign-up link.
(() => {
  const { settings: Settings, settingsForm, links } = AIOFF;
  const store = chrome.storage.local;
  const $ = (id) => document.getElementById(id);

  const showPaused = (paused) => document.body.toggleAttribute("data-paused", paused);

  Settings.load(store).then((s) => {
    showPaused(s.paused);
    settingsForm.render($("form"), s, (key, value) => {
      if (key === "paused") showPaused(value);
      Settings.save(store, { [key]: value });
    });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[Settings.KEY]) {
      Settings.load(store).then((s) => {
        showPaused(s.paused);
        settingsForm.update($("form"), s);
      });
    }
  });

  // Links: an empty address hides its link (and the sign-up section).
  const linkTargets = [
    ["source", links.REPO_URL],
    ["privacy", links.PRIVACY_URL],
    ["help-gemini", links.HELP_GEMINI_URL],
    ["policy-ai-mode", links.POLICY_AI_MODE_URL],
    ["signup-link", links.SIGNUP_URL],
  ];
  for (const [id, url] of linkTargets) {
    if (url) $(id).href = url;
    else $(id).hidden = true;
  }
  $("signup").hidden = !links.SIGNUP_URL;

  // The checklist is about Google Chrome; other Chromium browsers (Edge) have other menus.
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  const isChrome = brands.some((b) => b.brand === "Google Chrome");
  $("chrome-ai").hidden = brands.length > 0 && !isChrome;

  $("open-gemini-settings").addEventListener("click", () => chrome.tabs.create({ url: "chrome://settings/ai/gemini" }));
  $("open-options").addEventListener("click", () => chrome.runtime.openOptionsPage());
})();
