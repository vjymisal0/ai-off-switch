import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";
import { fakeStorage } from "./helpers/fake-storage.js";

const { settings } = loadLib("settings");

test("DEFAULTS match the spec", () => {
  assert.deepEqual({ ...settings.DEFAULTS }, {
    paused: false,
    googleHideOverview: true,
    googleAiModeOff: true,
    googleWebOnly: false,
    youtubeHideShorts: true,
  });
  assert.ok(Object.isFrozen(settings.DEFAULTS));
});

test("load returns DEFAULTS on empty storage", async () => {
  assert.deepEqual(await settings.load(fakeStorage()), { ...settings.DEFAULTS });
});

test("save merges and persists", async () => {
  const area = fakeStorage();
  const saved = await settings.save(area, { googleWebOnly: true });
  assert.equal(saved.googleWebOnly, true);
  assert.equal(saved.googleHideOverview, true);
  assert.equal((await settings.load(area)).googleWebOnly, true);
});

test("save ignores unknown keys and non-booleans", async () => {
  const area = fakeStorage();
  const saved = await settings.save(area, { evil: true, paused: "yes" });
  assert.deepEqual(saved, { ...settings.DEFAULTS });
  assert.ok(!("evil" in area.data.settings));
});

test("load drops unknown stored keys", async () => {
  const area = fakeStorage({ settings: { paused: true, junk: 1 } });
  const s = await settings.load(area);
  assert.equal(s.paused, true);
  assert.ok(!("junk" in s));
});

test("two quick saves both stick", async () => {
  const area = fakeStorage();
  await Promise.all([settings.save(area, { googleWebOnly: true }), settings.save(area, { youtubeHideShorts: false })]);
  const s = await settings.load(area);
  assert.equal(s.googleWebOnly, true);
  assert.equal(s.youtubeHideShorts, false);
});
