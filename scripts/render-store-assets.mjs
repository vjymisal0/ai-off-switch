// Dev-time: render the Chrome Web Store images into store/ with Playwright.
// Screenshots show the real extension pages, run with a stand-in chrome.* API and sample counts.
// Usage: node scripts/render-store-assets.mjs
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "store");
mkdirSync(out, { recursive: true });
const frame = pathToFileURL(path.join(root, "store/templates/frame.html")).href;

// Stand-in for chrome.* in extension pages (store images only, never shipped).
const stub = () => {
  const pad = (v) => String(v).padStart(2, "0");
  const d = new Date();
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const data = {
    settings: { paused: false, googleHideOverview: true, googleAiModeOff: true, googleWebOnly: false, youtubeHideShorts: true },
    counts: { [day]: { aiOverview: 133, aiMode: 81, shorts: 57 } },
  };
  window.chrome = {
    storage: {
      local: { get: async (k) => ({ [k]: structuredClone(data[k]) }), set: async () => {} },
      onChanged: { addListener: () => {} },
    },
    runtime: { getManifest: () => ({ version: "1.0.0" }), openOptionsPage: () => {} },
    tabs: { query: async () => [], create: () => {} },
  };
};

const shots = [
  ["screenshot-1-popup", "popup", "Google's AI answers, switched off", "Hides the AI Overview and turns off AI Mode. Pause everything with one switch."],
  ["screenshot-2-settings", "options", "Every switch in one place", "Turn each feature on or off. Changes reach open tabs right away."],
  ["screenshot-3-share", "card", "See what you skipped", "A weekly count, and a card you can save or copy. Drawn on your computer."],
  ["screenshot-4-privacy", "welcome", "No tracking. No data collected.", "Runs only on Google Search and YouTube. Open source, so anyone can check."],
];

const browser = await chromium.launch();
try {
  const shoot = async (name, url, width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme: "light" });
    await page.addInitScript(stub);
    await page.goto(url);
    await page.waitForTimeout(1600); // meter roll-up and fonts
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    await page.close();
    console.log(`${name}.png ${width}x${height}`);
  };
  for (const [name, view, title, sub] of shots) {
    const qs = new URLSearchParams({ kind: "shot", page: view, title, sub });
    await shoot(name, `${frame}?${qs}`, 1280, 800);
  }
  await shoot("promo-small-440x280", `${frame}?kind=tile`, 440, 280);
  await shoot("promo-marquee-1400x560", `${frame}?kind=marquee`, 1400, 560);

  // Store icon: 96x96 artwork centred on a transparent 128x128 canvas (store guideline).
  const svg = readFileSync(path.join(root, "extension/icons/icon.svg"), "utf8");
  const page = await browser.newPage({ viewport: { width: 128, height: 128 } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}img{display:block;margin:16px}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" width="96" height="96">`);
  await page.locator("img").evaluate((img) => img.decode());
  await page.screenshot({ path: path.join(out, "store-icon-128.png"), omitBackground: true });
  console.log("store-icon-128.png 128x128");
} finally {
  await browser.close();
}
