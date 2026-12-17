// Test helpers: load extension/lib classic scripts into this Node process,
// and build jsdom documents from fixture HTML.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import { JSDOM } from "jsdom";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const EXT = path.join(ROOT, "extension");

const loaded = new Set();

/** Evaluate extension/lib/<name>.js files (classic scripts) in the global scope. `ns` always first. */
export function loadLib(...names) {
  for (const name of ["ns", ...names]) {
    if (loaded.has(name)) continue;
    const file = path.join(EXT, "lib", `${name}.js`);
    vm.runInThisContext(readFileSync(file, "utf8"), { filename: file });
    loaded.add(name);
  }
  return globalThis.AIOFF;
}

/** Parse HTML into a jsdom Document. */
export function makeDom(html, url = "https://www.google.com/search?q=x") {
  return new JSDOM(html, { url }).window.document;
}

/** Read a fixture file from tests/fixtures. */
export function fixture(rel) {
  return readFileSync(path.join(ROOT, "tests", "fixtures", rel), "utf8");
}

export function readJson(rel) {
  return JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));
}
