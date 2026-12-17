// Content script for Google Search pages: hides the AI Overview and AI Mode entry
// points, and sends AI Mode / plain searches to web results when the page changes
// URL without a full load (full loads are handled by the declarativeNetRequest rules).
(() => {
  if (!["/", "/webhp", "/search"].includes(location.pathname)) return;

  const { settings: Settings, hider, detectGoogle, urlRules } = AIOFF;
  const store = chrome.storage.local;
  let current = null;
  let lastHref = "";
  let stopWatching = null;

  function report(kind, n) {
    if (n > 0) chrome.runtime.sendMessage({ type: "count", kind, n }).catch(() => {});
  }

  function redirectIfNeeded() {
    if (location.href === lastHref) return false;
    lastHref = location.href;
    const target =
      (current.googleAiModeOff && urlRules.aiModeRedirect(location.href)) ||
      (current.googleWebOnly && urlRules.webOnlyRedirect(location.href));
    if (target && target !== location.href) {
      location.replace(target);
      return true;
    }
    return false;
  }

  function scan() {
    if (!current || current.paused) return;
    if (redirectIfNeeded()) return;
    if (current.googleHideOverview) {
      report("aiOverview", hider.hideAll(detectGoogle.findAiOverviews(document), "aiOverview"));
    }
    if (current.googleAiModeOff) {
      report("aiMode", hider.hideAll(detectGoogle.findAiModeEntryPoints(document), "aiMode"));
    }
  }

  function apply(next) {
    current = next;
    if (next.paused || !next.googleHideOverview) hider.unhideAll(document, "aiOverview");
    if (next.paused || !next.googleAiModeOff) hider.unhideAll(document, "aiMode");
    if (next.paused) {
      if (stopWatching) stopWatching();
      stopWatching = null;
      return;
    }
    lastHref = "";
    if (!stopWatching) stopWatching = hider.watch(document.documentElement, scan);
    else scan();
  }

  Settings.load(store).then(apply);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[Settings.KEY]) Settings.load(store).then(apply);
  });
})();
