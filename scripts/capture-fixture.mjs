// Dev-time: open a live page in Playwright's Chromium, run reduce-fixture.js in it,
// and write the reduced HTML to tests/fixtures/<out>. Never shipped.
// Usage: node scripts/capture-fixture.mjs <url> <out> [keepText ...]
// Stops (exit 2) on a CAPTCHA or consent wall instead of trying to get past it.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [url, out, ...keep] = process.argv.slice(2);
const reducer = readFileSync(path.join(root, "scripts/reduce-fixture.js"), "utf8");

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage({ locale: "en-IN" });
try {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000); // AI Overview streams in after load
  const u = page.url();
  if (/\/sorry\/|consent\.|accounts\.google/.test(u) || (await page.content()).includes("unusual traffic")) {
    console.log(`BLOCKED: ${u}`);
    process.exit(2);
  }
  const html = await page.evaluate(`(${reducer.trim().replace(/;\s*$/, "")})(${JSON.stringify({ maxResults: 3, keep })})`);
  const file = path.join(root, "tests/fixtures", out);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log(`wrote ${out} ${html.length} bytes; final url ${u}`);
} finally {
  await browser.close();
}
