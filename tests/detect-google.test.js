import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib, makeDom, fixture } from "./helpers/load.js";

const { detectGoogle, strings } = loadLib("strings", "detect-google");
const page = (name) => makeDom(fixture(`google/${name}`));

const organicLinks = (doc) => [...doc.querySelectorAll("#rso a h3")].map((h) => h.closest("a"));
const containsAny = (el, nodes) => nodes.some((n) => el === n || el.contains(n));
const otherTabLinks = (el) => [...el.querySelectorAll("a[href]")].filter((a) => !a.getAttribute("href").includes("udm=50"));

test("strings cover English and Hindi", () => {
  assert.ok(strings.aiOverview.includes("AI Overview"));
  assert.ok(strings.aiOverview.includes("AI जवाब"));
  assert.ok(strings.aiMode.includes("AI Mode"));
  assert.ok(strings.aiMode.includes("एआई मोड"));
});

for (const [lang, label] of [["en", "AI Overview"], ["hi", "AI जवाब"]]) {
  test(`finds the AI Overview block (${lang})`, () => {
    const doc = page(`serp-${lang}-overview.html`);
    const found = detectGoogle.findAiOverviews(doc);
    assert.equal(found.length, 1);
    assert.ok(found[0].textContent.includes(label));
    assert.ok(!containsAny(found[0], organicLinks(doc)), "must not contain organic results");
    assert.ok(!found[0].contains(doc.querySelector("#center_col")), "must not contain the results column");
    assert.equal(found[0].parentElement, doc.querySelector("[role=main]"));
  });
}

test("no overview page: nothing found", () => {
  assert.deepEqual(detectGoogle.findAiOverviews(page("serp-en-no-overview.html")), []);
});

test("keeps organic result titled AI Overview", () => {
  const doc = page("serp-en-organic-mentions.html");
  assert.deepEqual(detectGoogle.findAiOverviews(doc), []);
  const rso = doc.querySelector("#rso");
  assert.ok(detectGoogle.findAiModeEntryPoints(doc).every((el) => !rso.contains(el)));
});

test("unknown language: no overview hidden, udm=50 link still hidden", () => {
  const doc = page("serp-de-overview.html");
  assert.deepEqual(detectGoogle.findAiOverviews(doc), []);
  const modes = detectGoogle.findAiModeEntryPoints(doc);
  assert.ok(modes.length >= 1);
  for (const el of modes) assert.ok(el.querySelector("a[href*='udm=50']") || el.matches("a[href*='udm=50']"));
});

for (const lang of ["en", "hi"]) {
  test(`finds AI Mode tab on results page (${lang})`, () => {
    const doc = page(`serp-${lang}-overview.html`);
    const modes = detectGoogle.findAiModeEntryPoints(doc);
    assert.equal(modes.length, 1);
    assert.equal(modes[0].getAttribute("role"), "listitem", "hide the whole tab, not just the link");
  });
}

test("finds AI Mode button on homepage", () => {
  const doc = page("home-en.html");
  const modes = detectGoogle.findAiModeEntryPoints(doc);
  assert.equal(modes.length, 2);
  for (const el of modes) assert.equal(el.tagName, "BUTTON");
  assert.ok(!modes.some((el) => el.contains(doc.querySelector("textarea"))), "never the search box");
});

test("never returns an element that contains another search tab", () => {
  for (const name of ["serp-en-overview.html", "serp-hi-overview.html", "serp-de-overview.html", "serp-en-no-overview.html", "home-en.html"]) {
    const doc = page(name);
    for (const el of detectGoogle.findAiModeEntryPoints(doc)) {
      assert.deepEqual(otherTabLinks(el), [], `${name}: ${el.outerHTML.slice(0, 80)}`);
    }
  }
});
