import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";
import { fakeStorage } from "./helpers/fake-storage.js";

const { counter } = loadLib("counter");
const day = (y, m, d) => new Date(y, m - 1, d, 12, 0, 0);

test("addCount creates today bucket", async () => {
  const area = fakeStorage();
  await counter.addCount(area, "aiOverview", 3, day(2026, 12, 17));
  assert.deepEqual(area.data.counts["2026-12-17"], { aiOverview: 3, aiMode: 0, shorts: 0 });
});

test("weekStats sums last 7 days only", async () => {
  const area = fakeStorage();
  await counter.addCount(area, "aiOverview", 1, day(2026, 12, 10)); // 7 days ago: excluded
  await counter.addCount(area, "aiOverview", 2, day(2026, 12, 11)); // 6 days ago: included
  await counter.addCount(area, "shorts", 5, day(2026, 12, 17));
  const s = await counter.weekStats(area, day(2026, 12, 17));
  assert.deepEqual(s, { aiOverview: 2, aiMode: 0, shorts: 5, headline: 2 });
});

test("old buckets pruned after 14 days", async () => {
  const area = fakeStorage();
  await counter.addCount(area, "aiMode", 1, day(2026, 12, 1));
  await counter.addCount(area, "aiMode", 1, day(2026, 12, 17));
  assert.deepEqual(Object.keys(area.data.counts), ["2026-12-17"]);
});

test("headline is aiOverview + aiMode", async () => {
  const area = fakeStorage();
  const now = day(2026, 12, 17);
  await counter.addCount(area, "aiOverview", 4, now);
  await counter.addCount(area, "aiMode", 6, now);
  await counter.addCount(area, "shorts", 9, now);
  assert.equal((await counter.weekStats(area, now)).headline, 10);
});

test("unknown kind and non-positive n ignored", async () => {
  const area = fakeStorage();
  await counter.addCount(area, "ads", 3, day(2026, 12, 17));
  await counter.addCount(area, "aiMode", 0, day(2026, 12, 17));
  await counter.addCount(area, "aiMode", -2, day(2026, 12, 17));
  assert.equal(area.data.counts, undefined);
});

test("counts arriving at the same time are all kept", async () => {
  const area = fakeStorage();
  const now = day(2026, 12, 17);
  await Promise.all([
    counter.addCount(area, "aiOverview", 1, now),
    counter.addCount(area, "aiMode", 1, now),
    counter.addCount(area, "aiOverview", 2, now),
  ]);
  assert.deepEqual(area.data.counts["2026-12-17"], { aiOverview: 3, aiMode: 1, shorts: 0 });
});
