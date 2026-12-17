// Dev-time: open a live page in Playwright's Chromium, run scripts/reduce-fixture.js
// in it, and write the reduced HTML to tests/fixtures/<out>. Never shipped.
// Usage: node scripts/capture-fixture.mjs <url> <out> '<keep JSON, e.g. [["a[href^=\"/shorts/\"]",6]]>' [waitMs]
// Stops (exit 2) on a CAPTCHA or consent wall instead of trying to get past it.
// Google Search shows a CAPTCHA to this browser; use it for YouTube only.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [url, out, keepJson = "[]", waitMs = "6000"] = process.argv.slice(2);
const reducer = readFileSync(path.join(root, "scripts/reduce-fixture.js"), "utf8")
  .replace(/^\s*\/\/.*$/gm, "")
  .trim();

const browser = await chromium.launch({ headless: process.env.HEADED !== "1" });
const page = await browser.newPage({ locale: "en-IN", viewport: { width: 1400, height: 1000 } });
try {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(Number(waitMs));
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(800);
  }
  const u = page.url();
  if (/\/sorry\/|consent\.|accounts\.google/.test(u) || (await page.content()).includes("unusual traffic")) {
    console.log(`BLOCKED: ${u}`);
    process.exit(2);
  }
  const html = await page.evaluate(`(${reducer})({ keep: ${keepJson} })`);
  const file = path.join(root, "tests/fixtures", out);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, html.replace(/></g, ">\n<"));
  console.log(`wrote ${out} ${html.length} bytes; shorts links ${(html.match(/href="\/shorts\//g) || []).length}, watch links ${(html.match(/href="\/watch/g) || []).length}`);
} finally {
  await browser.close();
}
