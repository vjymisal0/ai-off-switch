// Live end-to-end check: loads the unpacked extension into Playwright's Chromium and
// visits real Google and YouTube pages. Not part of `npm test` (needs the network and
// opens a browser window). Run: npm run e2e   (HEADLESS=1 npm run e2e to hide the window)
//
// If a site shows a CAPTCHA or consent page, this prints "BLOCKED: <url>" and skips that
// site's checks. It never tries to get past one.
// Exit code: 0 all passed, 1 a check failed, 2 a site was blocked (and nothing failed).
import { chromium } from "playwright";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EXT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../extension");
const SEARCH = "https://www.google.com/search?q=how+does+photosynthesis+work";
const LABELS = { overview: ["AI Overview", "AI जवाब"], mode: ["AI Mode", "एआई मोड"] };

let failed = false;
let blocked = false;
function report(name, outcome, detail = "") {
  if (outcome === "FAIL") failed = true;
  console.log(`${outcome.padEnd(4)}  ${name}${detail ? ` (${detail})` : ""}`);
}
const check = (name, ok, detail) => report(name, ok ? "PASS" : "FAIL", detail);

class Blocked extends Error {}

async function open(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  const now = page.url();
  const wall =
    /\/sorry\/|consent\.(google|youtube)\.com|accounts\.google\.com/.test(now) ||
    (await page.locator("#captcha-form, #recaptcha, iframe[src*='recaptcha']").count()) > 0;
  if (wall) throw new Blocked(now);
}

// What the page shows: AI Overview headings (and whether we hid them), visible AI Mode entry points.
function googleState(page) {
  return page.evaluate((labels) => {
    const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
    const visible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const headings = [...document.querySelectorAll("[role=heading], h1, h2, h3")].filter(
      (el) => labels.overview.includes(norm(el.textContent)) && !el.closest("#rso, a")
    );
    const modeLinks = [...document.querySelectorAll("a[href*='udm=50'], a, button, [role=link], [role=tab]")].filter(
      (el) =>
        !el.closest("#rso") &&
        ((el.matches("a[href*='udm=50']")) || labels.mode.includes(norm(el.getAttribute("aria-label")) || norm(el.textContent)))
    );
    return {
      overviews: headings.length,
      overviewsHiddenByUs: headings.filter((el) => el.closest("[data-aioff-hidden='aiOverview']")).length,
      overviewsVisible: headings.filter(visible).length,
      aiModeVisible: modeLinks.filter(visible).length,
    };
  }, LABELS);
}

async function extensionId(context) {
  const worker = context.serviceWorkers()[0] || (await context.waitForEvent("serviceworker", { timeout: 15000 }));
  return new URL(worker.url()).host;
}

async function setSwitch(context, id, key, value) {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${id}/options/options.html`);
  const box = page.locator(`input[name=${key}]`);
  await box.waitFor();
  if ((await box.isChecked()) !== value) await box.click();
  await page.waitForTimeout(500);
  await page.close();
}

async function googleChecks(context, page, id) {
  const en = `${SEARCH}&hl=en`;
  await open(page, en);
  let s = await googleState(page);
  if (s.overviews === 0) report("1. AI Overview hidden (en)", "SKIP", "Google showed no AI Overview for this query");
  else check("1. AI Overview hidden (en)", s.overviewsHiddenByUs === s.overviews && s.overviewsVisible === 0, JSON.stringify(s));
  check("1. no visible AI Mode tab (en)", s.aiModeVisible === 0, `visible: ${s.aiModeVisible}`);

  await open(page, "https://www.google.com/search?q=test&udm=50");
  const finalUrl = new URL(page.url());
  check("2. AI Mode URL lands on web results", finalUrl.searchParams.get("udm") === "14", page.url());

  await open(page, `${SEARCH}&hl=hi`);
  s = await googleState(page);
  if (s.overviews === 0) report("3. AI Overview hidden (hi)", "SKIP", "Google showed no AI Overview for this query");
  else check("3. AI Overview hidden (hi)", s.overviewsHiddenByUs === s.overviews && s.overviewsVisible === 0, JSON.stringify(s));
  check("3. no visible AI Mode tab (hi)", s.aiModeVisible === 0, `visible: ${s.aiModeVisible}`);

  await setSwitch(context, id, "googleHideOverview", false);
  await open(page, en);
  s = await googleState(page);
  if (s.overviews === 0) report("5. switch off shows AI Overview again", "SKIP", "Google showed no AI Overview for this query");
  else check("5. switch off shows AI Overview again", s.overviewsVisible > 0 && s.overviewsHiddenByUs === 0, JSON.stringify(s));
  await setSwitch(context, id, "googleHideOverview", true);
}

async function youtubeChecks(page) {
  // Signed-out YouTube home has no feed, so search results stand in for it.
  await open(page, "https://www.youtube.com/results?search_query=cooking");
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(800);
  }
  const s = await page.evaluate(() => {
    const visible = (el) => el.checkVisibility();
    const inFeed = (sel) => [...document.querySelectorAll(`#page-manager ${sel}`)];
    return {
      shortsVisible: inFeed("a[href^='/shorts/']").filter(visible).length,
      shortsHidden: document.querySelectorAll("[data-aioff-hidden='shorts']").length,
      videosVisible: inFeed("a#video-title[href^='/watch'], a#video-title-link[href^='/watch']").filter(visible).length,
    };
  });
  check("4. no visible Shorts in YouTube results", s.shortsVisible === 0, JSON.stringify(s));
  check("4. regular videos still visible", s.videosVisible > 0, `visible: ${s.videosVisible}`);
}

const profile = mkdtempSync(path.join(os.tmpdir(), "aioff-e2e-"));
const headless = process.env.HEADLESS === "1";
const context = await chromium.launchPersistentContext(profile, {
  headless,
  channel: headless ? "chromium" : undefined, // new headless mode, which can load extensions
  locale: "en-IN",
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
try {
  const id = await extensionId(context);
  console.log(`extension id ${id}`);
  const page = await context.newPage();
  for (const [site, run] of [["Google", () => googleChecks(context, page, id)], ["YouTube", () => youtubeChecks(page)]]) {
    try {
      await run();
    } catch (err) {
      if (!(err instanceof Blocked)) throw err;
      blocked = true;
      console.log(`BLOCKED: ${err.message} (${site} checks skipped; nothing was bypassed)`);
    }
  }
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}
process.exit(failed ? 1 : blocked ? 2 : 0);
