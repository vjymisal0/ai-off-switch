// Options page: the same switches as the popup, plus the trust promise and its links.
(() => {
  const { settings: Settings, settingsForm, links } = AIOFF;
  const store = chrome.storage.local;
  const form = document.getElementById("form");

  const showPaused = (paused) => document.body.toggleAttribute("data-paused", paused);

  Settings.load(store).then((s) => {
    showPaused(s.paused);
    settingsForm.render(form, s, (key, value) => {
      if (key === "paused") showPaused(value);
      Settings.save(store, { [key]: value });
    });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[Settings.KEY]) {
      Settings.load(store).then((s) => {
        showPaused(s.paused);
        settingsForm.update(form, s);
      });
    }
  });

  for (const [id, url] of [["source", links.REPO_URL], ["privacy", links.PRIVACY_URL]]) {
    const a = document.getElementById(id);
    if (url) a.href = url;
    else a.hidden = true;
  }
})();
