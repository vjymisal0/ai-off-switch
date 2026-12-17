import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib, makeDom } from "./helpers/load.js";

const { settingsForm, settings } = loadLib("settings", "settings-form");

const ORDER = [
  ["paused", "Pause everywhere"],
  ["googleHideOverview", "Hide AI Overview"],
  ["googleAiModeOff", "Turn off AI Mode"],
  ["googleWebOnly", "Web results only"],
  ["youtubeHideShorts", "Hide Shorts"],
];

function setup(values = settings.DEFAULTS) {
  const doc = makeDom("<div id='form'></div>");
  const container = doc.getElementById("form");
  const calls = [];
  settingsForm.render(container, { ...values }, (key, value) => calls.push([key, value]));
  return { container, calls };
}

test("render creates five switches in order with labels", () => {
  const { container } = setup();
  const inputs = [...container.querySelectorAll("input[type=checkbox]")];
  assert.deepEqual(inputs.map((i) => i.name), ORDER.map(([k]) => k));
  for (const [i, [, label]] of ORDER.entries()) {
    const lbl = inputs[i].closest("label");
    assert.ok(lbl, "each switch sits in a label");
    assert.ok(lbl.textContent.includes(label), `label "${label}"`);
    assert.equal(inputs[i].getAttribute("role"), "switch");
  }
});

test("toggle calls onChange with key and checked", () => {
  const { container, calls } = setup();
  container.querySelector("input[name=googleWebOnly]").click();
  container.querySelector("input[name=googleHideOverview]").click();
  assert.deepEqual(calls, [["googleWebOnly", true], ["googleHideOverview", false]]);
});

test("render reflects settings values", () => {
  const { container } = setup({ ...settings.DEFAULTS, paused: true, youtubeHideShorts: false });
  assert.equal(container.querySelector("input[name=paused]").checked, true);
  assert.equal(container.querySelector("input[name=youtubeHideShorts]").checked, false);
  assert.equal(container.querySelector("input[name=googleAiModeOff]").checked, true);
});

test("render twice replaces the form", () => {
  const { container } = setup();
  settingsForm.render(container, { ...settings.DEFAULTS }, () => {});
  assert.equal(container.querySelectorAll("input[type=checkbox]").length, 5);
});
