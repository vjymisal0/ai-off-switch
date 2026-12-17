import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib, readJson } from "./helpers/load.js";

const { GOOGLE_DOMAINS } = loadLib("google-domains");
const aiMode = readJson("extension/rules/ai-mode.json");
const webOnly = readJson("extension/rules/web-only.json");
const expectedDomains = GOOGLE_DOMAINS.map((d) => `www.${d}`);
const UDM14 = { transform: { queryTransform: { addOrReplaceParams: [{ key: "udm", value: "14" }] } } };

function checkCommon(rule) {
  assert.deepEqual(rule.condition.resourceTypes, ["main_frame"]);
  assert.deepEqual(rule.condition.requestDomains, expectedDomains);
  return new RegExp(rule.condition.regexFilter);
}

test("ai-mode rule", () => {
  assert.equal(aiMode.length, 1);
  const [r] = aiMode;
  assert.equal(r.priority, 3);
  const re = checkCommon(r);
  assert.ok(re.test("https://www.google.com/search?q=x&udm=50"));
  assert.ok(re.test("https://www.google.co.in/search?udm=50&q=x"));
  assert.ok(!re.test("https://www.google.com/search?q=x&udm=14"));
  assert.ok(!re.test("https://www.google.com/search?q=x&udm=500"));
  assert.equal(r.action.type, "redirect");
  assert.deepEqual(r.action.redirect, UDM14);
});

test("web-only rules", () => {
  const allow = webOnly.find((r) => r.action.type === "allow");
  const redirect = webOnly.find((r) => r.action.type === "redirect");
  assert.equal(webOnly.length, 2);
  assert.notEqual(webOnly[0].id, webOnly[1].id);
  assert.equal(allow.priority, 2);
  assert.equal(redirect.priority, 1);
  const allowRe = checkCommon(allow);
  const redirectRe = checkCommon(redirect);
  for (const u of ["https://www.google.com/search?q=x&tbm=isch", "https://www.google.com/search?udm=2&q=x", "https://www.google.com/search?q=x&udm=14"]) {
    assert.ok(allowRe.test(u), u);
  }
  assert.ok(!allowRe.test("https://www.google.com/search?q=x"));
  assert.ok(redirectRe.test("https://www.google.com/search?q=x"));
  assert.deepEqual(redirect.action.redirect, UDM14);
});

test("ai-mode priority beats web-only allow", () => {
  const allow = webOnly.find((r) => r.action.type === "allow");
  assert.ok(aiMode[0].priority > allow.priority);
});
