import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";

const { urlRules } = loadLib("google-domains", "url-rules");
const { aiModeRedirect, webOnlyRedirect, isGoogleSearchUrl } = urlRules;

test("isGoogleSearchUrl accepts country domains and rejects lookalikes", () => {
  assert.equal(isGoogleSearchUrl("https://www.google.com/search?q=x"), true);
  assert.equal(isGoogleSearchUrl("https://www.google.co.in/search?q=x"), true);
  assert.equal(isGoogleSearchUrl("https://www.google.com/"), false);
  assert.equal(isGoogleSearchUrl("https://www.google.evil.com/search?q=x"), false);
  assert.equal(isGoogleSearchUrl("https://google.com.evil.io/search?q=x"), false);
  assert.equal(isGoogleSearchUrl("not a url"), false);
});

test("aiModeRedirect swaps udm=50 for udm=14", () => {
  assert.equal(
    aiModeRedirect("https://www.google.com/search?q=x&udm=50"),
    "https://www.google.com/search?q=x&udm=14"
  );
  assert.equal(
    aiModeRedirect("https://www.google.co.in/search?udm=50&q=a+b&aep=1"),
    "https://www.google.co.in/search?udm=14&q=a+b&aep=1"
  );
});

test("aiModeRedirect with no query goes to homepage", () => {
  assert.equal(aiModeRedirect("https://www.google.com/search?udm=50"), "https://www.google.com/");
  assert.equal(aiModeRedirect("https://www.google.de/search?udm=50&q="), "https://www.google.de/");
});

test("aiModeRedirect ignores non-AI-mode", () => {
  assert.equal(aiModeRedirect("https://www.google.com/search?q=x"), null);
  assert.equal(aiModeRedirect("https://www.google.com/search?q=x&udm=14"), null);
});

test("webOnlyRedirect adds udm=14 to plain searches", () => {
  assert.equal(
    webOnlyRedirect("https://www.google.com/search?q=x"),
    "https://www.google.com/search?q=x&udm=14"
  );
});

test("webOnlyRedirect leaves tbm/udm searches alone", () => {
  for (const extra of ["&tbm=isch", "&tbm=nws", "&tbm=vid", "&tbm=shop", "&udm=2", "&udm=7", "&udm=14", "&udm=50"]) {
    assert.equal(webOnlyRedirect(`https://www.google.com/search?q=x${extra}`), null, extra);
  }
  assert.equal(webOnlyRedirect("https://www.google.com/search"), null, "no query");
});

test("no loop", () => {
  const w = webOnlyRedirect("https://www.google.com/search?q=x");
  assert.equal(webOnlyRedirect(w), null);
  const a = aiModeRedirect("https://www.google.com/search?q=x&udm=50");
  assert.equal(aiModeRedirect(a), null);
  assert.equal(webOnlyRedirect(a), null);
});

test("non-search and lookalike hosts ignored", () => {
  for (const u of [
    "https://www.google.com/",
    "https://www.google.com/maps?q=x&udm=50",
    "https://www.google.evil.com/search?q=x&udm=50",
    "https://google.com.evil.io/search?q=x&udm=50",
  ]) {
    assert.equal(aiModeRedirect(u), null, u);
    assert.equal(webOnlyRedirect(u.replace("&udm=50", "")), null, u);
  }
});
