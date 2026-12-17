import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { EXT } from "./helpers/load.js";

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(js|html|css)$/.test(name)) out.push(p);
  }
  return out;
}

const files = walk(EXT);
const rel = (p) => path.relative(EXT, p).split(path.sep).join("/");

const FORBIDDEN = [
  /\bfetch\s*\(/,
  /XMLHttpRequest/,
  /sendBeacon/,
  /\bWebSocket\b/,
  /\bEventSource\b/,
  /importScripts\(\s*["'`]https?:/,
  /<script[^>]+src=["']https?:/i,
  /<link[^>]+href=["']https?:/i,
  /@import\s+url\(\s*["']?https?:/i,
  /\bsrc=["']https?:/i,
  /url\(\s*["']?https?:/i,
];

test("shipped code makes no network calls", () => {
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const re of FORBIDDEN) assert.ok(!re.test(text), `${rel(f)} matches ${re}`);
  }
});

test("only allowed external URLs appear", () => {
  const allowedFiles = new Set(["lib/links.js", "lib/google-domains.js"]);
  for (const f of files) {
    if (allowedFiles.has(rel(f))) continue;
    const text = readFileSync(f, "utf8");
    const m = text.match(/https?:\/\/[^\s"'`)<>]+/);
    assert.equal(m, null, `${rel(f)} contains a URL literal (${m && m[0]}); use AIOFF.links`);
  }
});
