import { test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { loadLib, makeDom } from "./helpers/load.js";

const { hider } = loadLib("hider");

function doc3() {
  return makeDom(`<div id="a">a</div><div id="b" style="display: flex">b</div><div id="c">c</div>`);
}

test("hideAll hides and marks", () => {
  const d = doc3();
  const a = d.getElementById("a");
  assert.equal(hider.hideAll([a], "aiOverview"), 1);
  assert.equal(a.style.getPropertyValue("display"), "none");
  assert.equal(a.style.getPropertyPriority("display"), "important");
  assert.equal(a.getAttribute("data-aioff-hidden"), "aiOverview");
});

test("hideAll returns only newly hidden count", () => {
  const d = doc3();
  const els = [d.getElementById("a"), d.getElementById("b")];
  assert.equal(hider.hideAll(els, "aiMode"), 2);
  assert.equal(hider.hideAll(els, "aiMode"), 0);
  assert.equal(hider.hideAll([...els, d.getElementById("c")], "aiMode"), 1);
});

test("unhideAll restores only that kind", () => {
  const d = doc3();
  const [a, b, c] = ["a", "b", "c"].map((id) => d.getElementById(id));
  hider.hideAll([a, b], "aiOverview");
  hider.hideAll([c], "shorts");
  hider.unhideAll(d, "aiOverview");
  assert.equal(a.style.getPropertyValue("display"), "");
  assert.equal(b.style.getPropertyValue("display"), "flex", "original inline display restored");
  assert.ok(!a.hasAttribute("data-aioff-hidden"));
  assert.equal(c.style.getPropertyValue("display"), "none");
  assert.equal(c.getAttribute("data-aioff-hidden"), "shorts");
});

test("watch rescans after mutation and throttles", async () => {
  const d = doc3();
  let calls = 0;
  const stop = hider.watch(d.documentElement, () => calls++, { intervalMs: 40 });
  assert.equal(calls, 1, "scans once immediately");
  for (let i = 0; i < 10; i++) d.body.appendChild(d.createElement("p"));
  await sleep(120);
  assert.ok(calls >= 2, `rescanned (calls=${calls})`);
  assert.ok(calls <= 3, `throttled (calls=${calls})`);
  stop();
});

test("stop() ends scanning", async () => {
  const d = doc3();
  let calls = 0;
  const stop = hider.watch(d.documentElement, () => calls++, { intervalMs: 20 });
  stop();
  d.body.appendChild(d.createElement("p"));
  await sleep(60);
  assert.equal(calls, 1);
});

test("hiding does not trigger a rescan by itself", async () => {
  const d = doc3();
  let calls = 0;
  const stop = hider.watch(d.documentElement, () => calls++, { intervalMs: 20 });
  hider.hideAll([d.getElementById("a")], "aiMode");
  await sleep(60);
  assert.equal(calls, 1);
  stop();
});

test("syncAll unhides elements that no longer match and hides new ones", () => {
  const d = doc3();
  const [a, b, c] = ["a", "b", "c"].map((id) => d.getElementById(id));
  hider.hideAll([a], "shorts");
  hider.hideAll([c], "aiMode");
  assert.equal(hider.syncAll(d, [b], "shorts"), 1);
  assert.ok(!a.hasAttribute("data-aioff-hidden"), "a reused element is shown again");
  assert.equal(a.style.getPropertyValue("display"), "");
  assert.equal(b.getAttribute("data-aioff-hidden"), "shorts");
  assert.equal(c.getAttribute("data-aioff-hidden"), "aiMode", "other kinds untouched");
});

test("watch can rescan on watched attribute changes", async () => {
  const d = makeDom(`<a id="x" href="/shorts/abc">x</a>`);
  let calls = 0;
  const stop = hider.watch(d.documentElement, () => calls++, { intervalMs: 20, attributes: ["href"] });
  d.getElementById("x").setAttribute("href", "/watch?v=1");
  await sleep(60);
  assert.equal(calls, 2);
  stop();
});
