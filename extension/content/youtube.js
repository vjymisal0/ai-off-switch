// Content script for YouTube: hides Shorts shelves, single Shorts in feeds, and the
// Shorts menu entries. YouTube is a single-page app, so the page is watched for changes.
(() => {
  const { settings: Settings, hider, detectYouTube } = AIOFF;
  const store = chrome.storage.local;
  let current = null;
  let stopWatching = null;

  function scan() {
    if (!current || current.paused || !current.youtubeHideShorts) return;
    const n = hider.hideAll(detectYouTube.findShortsShelves(document), "shorts");
    hider.hideAll(detectYouTube.findShortsNavEntries(document), "shorts"); // menu entries are not counted
    if (n > 0) chrome.runtime.sendMessage({ type: "count", kind: "shorts", n }).catch(() => {});
  }

  function apply(next) {
    current = next;
    const on = !next.paused && next.youtubeHideShorts;
    if (!on) {
      hider.unhideAll(document, "shorts");
      if (stopWatching) stopWatching();
      stopWatching = null;
      return;
    }
    if (!stopWatching) stopWatching = hider.watch(document.documentElement, scan, { intervalMs: 250 });
    else scan();
  }

  Settings.load(store).then(apply);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[Settings.KEY]) Settings.load(store).then(apply);
  });
})();
