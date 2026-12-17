import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";

const { report } = loadLib("report");
const BASE = "https://github.com/example/ai-off-switch/issues/new";

test("issue link has no page address unless given", () => {
  const u = new URL(report.issueUrl(BASE, { version: "1.0.0", browser: "Google Chrome 138" }));
  assert.equal(u.origin + u.pathname, BASE);
  assert.ok(u.searchParams.get("title"));
  const body = u.searchParams.get("body");
  assert.match(body, /Extension version: 1\.0\.0/);
  assert.match(body, /Browser: Google Chrome 138/);
  assert.doesNotMatch(body, /Page:/);
});

test("issue link includes page address when given", () => {
  const page = "https://www.google.com/search?q=x&udm=50";
  const u = new URL(report.issueUrl(BASE, { version: "1.0.0", browser: "Edge 140", pageUrl: page }));
  assert.ok(u.searchParams.get("body").includes(`Page: ${page}`));
});
