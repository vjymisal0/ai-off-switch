// Local-only weekly counter of what was hidden. Daily buckets under the "counts" key:
// { "YYYY-MM-DD": { aiOverview, aiMode, shorts } }. Nothing ever leaves the browser.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.counter = (() => {
  const KEY = "counts";
  const KINDS = Object.freeze(["aiOverview", "aiMode", "shorts"]);
  const KEEP_DAYS = 14;
  const WEEK_DAYS = 7;

  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const daysBack = (now, n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const lastKeys = (now, n) => Array.from({ length: n }, (_, i) => dayKey(daysBack(now, i)));
  const empty = () => Object.fromEntries(KINDS.map((k) => [k, 0]));

  // Read-modify-write steps run one after another, so counts that arrive together are all kept.
  let queue = Promise.resolve();
  function addCount(area, kind, n, now = new Date()) {
    const run = queue.then(() => addNow(area, kind, n, now));
    queue = run.catch(() => {});
    return run;
  }

  async function addNow(area, kind, n, now) {
    if (!KINDS.includes(kind) || !(n > 0)) return;
    const counts = (await area.get(KEY))[KEY] || {};
    const today = dayKey(now);
    const bucket = { ...empty(), ...counts[today] };
    bucket[kind] += n;
    const keep = new Set(lastKeys(now, KEEP_DAYS));
    const next = {};
    for (const [k, v] of Object.entries(counts)) if (keep.has(k)) next[k] = v;
    next[today] = bucket;
    await area.set({ [KEY]: next });
  }

  async function weekStats(area, now = new Date()) {
    const counts = (await area.get(KEY))[KEY] || {};
    const sum = empty();
    for (const k of lastKeys(now, WEEK_DAYS)) {
      for (const kind of KINDS) sum[kind] += (counts[k] && counts[k][kind]) || 0;
    }
    return { ...sum, headline: sum.aiOverview + sum.aiMode };
  }

  return { KEY, KINDS, addCount, weekStats };
})();
