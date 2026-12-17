import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib, makeDom, fixture } from "./helpers/load.js";

const { detectYouTube } = loadLib("detect-youtube");
const page = (name) => makeDom(fixture(`youtube/${name}`), "https://www.youtube.com/");
const shortsLinks = (el) => el.querySelectorAll("a[href^='/shorts/']").length;
const watchLinks = (el) => el.querySelectorAll("a[href^='/watch']").length;

function assertOnlyShorts(found) {
  for (const el of found) {
    assert.ok(shortsLinks(el) >= 1, `${el.tagName} has no Shorts link`);
    assert.equal(watchLinks(el), 0, `${el.tagName} contains a normal video`);
  }
}

test("finds Shorts shelf on home", () => {
  const doc = page("home.html");
  const found = detectYouTube.findShortsShelves(doc);
  assert.equal(found.length, 1);
  assert.equal(found[0].tagName, "YTD-RICH-SECTION-RENDERER");
  assertOnlyShorts(found);
});

test("finds Shorts shelf and single Shorts on search", () => {
  const doc = page("search.html");
  const found = detectYouTube.findShortsShelves(doc);
  assertOnlyShorts(found);
  assert.ok(found.some((el) => el.tagName === "GRID-SHELF-VIEW-MODEL"), "the Shorts shelf");
  assert.ok(found.some((el) => el.tagName === "YTD-VIDEO-RENDERER"), "single Short results");
  for (const a of doc.querySelectorAll("#page-manager a[href^='/shorts/']")) {
    assert.ok(found.some((el) => el.contains(a)), `Short left visible: ${a.getAttribute("href")}`);
  }
  assert.ok(!found.some((el) => el.matches("ytd-item-section-renderer, ytd-section-list-renderer")));
});

test("finds the reel shelf next to a video", () => {
  const doc = page("watch.html");
  const found = detectYouTube.findShortsShelves(doc);
  assert.ok(found.some((el) => el.tagName === "YTD-REEL-SHELF-RENDERER"));
  assert.ok(!found.some((el) => el.matches("ytd-item-section-renderer, ytd-watch-next-secondary-results-renderer, #secondary")));
  assertOnlyShorts(found);
});

test("finds Shorts entry in left menu and mini menu", () => {
  const doc = page("home.html");
  const found = detectYouTube.findShortsNavEntries(doc);
  assert.deepEqual(found.map((el) => el.tagName).sort(), ["YTD-GUIDE-ENTRY-RENDERER", "YTD-MINI-GUIDE-ENTRY-RENDERER"]);
  for (const el of found) assert.ok(!el.querySelector("a[title='Home'], a[title='Subscriptions']"));
  const search = page("search.html");
  assert.equal(detectYouTube.findShortsNavEntries(search).length, 1);
});

test("mixed shelf stays", () => {
  const doc = page("mixed-shelf.html");
  const found = detectYouTube.findShortsShelves(doc);
  assert.ok(!found.some((el) => el.matches("ytd-rich-section-renderer, ytd-rich-shelf-renderer")), "the shelf itself stays");
  for (const a of doc.querySelectorAll("a[href^='/watch']")) {
    assert.ok(!found.some((el) => el.contains(a)), `normal video hidden: ${a.getAttribute("href")}`);
  }
});

test("video titled Shorts stays", () => {
  const doc = page("mixed-shelf.html");
  const found = detectYouTube.findShortsShelves(doc);
  for (const el of found) assert.ok(!el.textContent.includes("My Shorts collection"));
  assert.deepEqual(detectYouTube.findShortsNavEntries(doc), []);
});

test("single Shorts are hidden only on home, search, subscriptions and watch pages", () => {
  const yes = ["https://www.youtube.com/", "https://www.youtube.com/results?search_query=x", "https://www.youtube.com/feed/subscriptions", "https://www.youtube.com/watch?v=abc"];
  const no = ["https://www.youtube.com/@chef/shorts", "https://www.youtube.com/feed/subscriptions/shorts", "https://www.youtube.com/feed/history", "https://www.youtube.com/shorts/abc", "https://www.youtube.com/@chef"];
  for (const u of yes) assert.equal(detectYouTube.isFeedPage(u), true, u);
  for (const u of no) assert.equal(detectYouTube.isFeedPage(u), false, u);
});
