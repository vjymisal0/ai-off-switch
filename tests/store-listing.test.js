import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./helpers/load.js";

const doc = readFileSync(path.join(ROOT, "docs/store-listing.md"), "utf8");
const section = (title) => {
  const start = doc.indexOf(`## ${title}`);
  assert.ok(start >= 0, `missing section "## ${title}"`);
  const rest = doc.slice(start + title.length + 3);
  const next = rest.search(/\n## /);
  return (next < 0 ? rest : rest.slice(0, next)).trim();
};

test("short description is at most 132 characters", () => {
  const short = section("Short description");
  assert.ok(short.length > 0 && short.length <= 132, `${short.length} characters`);
});

test("search phrases appear between 1 and 4 times in the description", () => {
  const text = section("Description").toLowerCase();
  for (const phrase of ["hide ai overview", "turn off ai mode", "remove ai from google", "hide youtube shorts"]) {
    const n = text.split(phrase).length - 1;
    assert.ok(n >= 1 && n <= 4, `"${phrase}" appears ${n} times`);
  }
});

test("single purpose statement", () => {
  assert.equal(section("Single purpose"), "Remove AI and clutter from Google Search and YouTube.");
});

test("every permission and host is justified", () => {
  const just = section("Permission justifications");
  for (const word of ["storage", "declarativeNetRequest", "activeTab", "Google Search domains", "www.youtube.com"]) {
    assert.ok(just.includes(word), `no justification for ${word}`);
  }
});
