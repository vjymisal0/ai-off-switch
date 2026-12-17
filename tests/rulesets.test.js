import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";

const { rulesets, settings } = loadLib("settings", "rulesets");
const s = (patch) => ({ ...settings.DEFAULTS, ...patch });

test("defaults enable ai-mode only", () => {
  assert.deepEqual(rulesets.rulesetsFor(s({})), { enableRulesetIds: ["ai-mode"], disableRulesetIds: ["web-only"] });
});

test("web-only enabled when googleWebOnly", () => {
  assert.deepEqual(rulesets.rulesetsFor(s({ googleWebOnly: true })), {
    enableRulesetIds: ["ai-mode", "web-only"],
    disableRulesetIds: [],
  });
});

test("ai-mode disabled when googleAiModeOff is false", () => {
  assert.deepEqual(rulesets.rulesetsFor(s({ googleAiModeOff: false })), {
    enableRulesetIds: [],
    disableRulesetIds: ["ai-mode", "web-only"],
  });
});

test("paused disables all rulesets", () => {
  assert.deepEqual(rulesets.rulesetsFor(s({ paused: true, googleWebOnly: true })), {
    enableRulesetIds: [],
    disableRulesetIds: ["ai-mode", "web-only"],
  });
});
