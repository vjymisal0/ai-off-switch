// User settings, stored under the "settings" key of chrome.storage.local.
// `area` is any object with promise-based get(keys) / set(obj), like chrome.storage.local.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.settings = (() => {
  const KEY = "settings";
  const DEFAULTS = Object.freeze({
    paused: false,
    googleHideOverview: true,
    googleAiModeOff: true,
    googleWebOnly: false,
    youtubeHideShorts: true,
  });

  function clean(obj) {
    const out = {};
    for (const k of Object.keys(DEFAULTS)) {
      if (obj && typeof obj[k] === "boolean") out[k] = obj[k];
    }
    return out;
  }

  async function load(area) {
    const stored = (await area.get(KEY))[KEY];
    return { ...DEFAULTS, ...clean(stored) };
  }

  // Saves run one after another, so two quick toggles both stick.
  let queue = Promise.resolve();
  function save(area, patch) {
    const run = queue.then(async () => {
      const next = { ...(await load(area)), ...clean(patch) };
      await area.set({ [KEY]: next });
      return next;
    });
    queue = run.catch(() => {});
    return run;
  }

  return { KEY, DEFAULTS, load, save };
})();
