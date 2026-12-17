# AI Off Switch — Stage 1 (v1.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship v1.0 of a Manifest V3 Chrome extension that hides Google's AI Overview, turns off AI Mode, offers a web-results-only mode, hides YouTube Shorts, and shows a local-only counter with a shareable card.

**Architecture:** Plain-JavaScript MV3 extension in `extension/` with no build step. Pure logic (URL rules, detection, counting, settings) lives in `extension/lib/*.js` as classic scripts that attach to `globalThis.AIOFF`, so the same files load in content scripts, extension pages, the service worker (`importScripts`) and Node tests. URL redirects use static `declarativeNetRequest` rulesets toggled by the service worker, with a content-script fallback for in-page navigation. DOM features use content scripts at `document_start` with a throttled `MutationObserver`.

**Tech Stack:** Chrome MV3, plain JS (ES2022), Node 24 `node:test`, `jsdom` (dev only), `playwright` (dev only: live e2e + icon rendering), PowerShell `Compress-Archive` for packaging.

**Spec:** `docs/superpowers/specs/2026-12-17-ai-off-switch-design.md` (read it; this plan implements its **Stage 1**: goals 1, 2, 3, 7, 8–12).

## Global Constraints

- Manifest V3; must load unchanged in current stable Chrome and Microsoft Edge.
- Permissions exactly: `storage`, `declarativeNetRequest`, `activeTab`. (`activeTab` is a plan decision: it shows no install warning and is needed only so "Something broke?" can include the current page's address when the user ticks the box, spec goal 11.) Host permissions only Google Search country domains and `https://www.youtube.com/*`. Never `<all_urls>`, never `m.youtube.com`.
- The first submitted manifest already lists **every** host permission v1 needs, including `www.youtube.com` (stage 2 must not add hosts).
- No network requests made by the extension itself: no `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, remote `src`/`href`, remote fonts/images. Only user-clicked links (GitHub issue, source, store support, email sign-up, privacy policy) open in a new tab.
- No analytics or telemetry of any kind. No remote code, no remotely fetched rules or selectors.
- No runtime dependencies; dev dependencies never ship in the package.
- A false hide is worse than a missed hide: when unsure, leave the element visible.
- Never break Google or YouTube functionality (search tabs, playback, comments, navigation).
- Element detection by visible text, ARIA labels, roles, structure, URL parameters; class names only as a secondary hint, never alone.
- Detection strings at least English and Hindi.
- Nothing in Goals is paywalled.
- Commits: plain `git commit -m "<message>"`. No co-author or AI attribution trailers (owner's rule).

## Review Focus

1. **A normal search result that mentions "AI Overview" or "AI Mode"** (e.g. a news article about them) must stay visible. Pinned in Task 4 (`keeps organic result titled AI Overview`).
2. **Google in a language without our strings** (e.g. German UI): AI Overview is left alone (no wrong hide), but AI Mode links are still caught via `udm=50` in their `href`. Pinned in Task 4 (`unknown language: no overview hidden, udm=50 link still hidden`).
3. **User flips a switch off, or pauses, with the page open**: hidden elements reappear without reload, and redirect rulesets are disabled. Pinned in Task 2 (`paused disables all rulesets`) and Task 5 (`unhideAll restores only that kind`).
4. **Web-only mode on Images/News/Videos/Shopping searches, or URLs that already have `udm`**: unchanged, no redirect loop. Pinned in Task 3 (`webOnlyRedirect leaves tbm/udm searches alone`, `no loop`).
5. **A YouTube section mixing Shorts and regular videos, or a regular video titled "Shorts"**: not hidden. Pinned in Task 6 (`mixed shelf stays`, `video titled Shorts stays`).

---

## File Structure

```
extension/                     # the shipped package (zip this folder only)
  manifest.json
  background.js                # service worker: defaults on install, welcome tab, ruleset toggling, count messages
  lib/ns.js                    # globalThis.AIOFF = globalThis.AIOFF || {}
  lib/google-domains.js        # AIOFF.GOOGLE_DOMAINS (generated list, committed)
  lib/strings.js               # AIOFF.strings: detection labels per language
  lib/settings.js              # AIOFF.settings: DEFAULTS, load, save
  lib/counter.js               # AIOFF.counter: addCount, weekStats
  lib/rulesets.js              # AIOFF.rulesets: rulesetsFor
  lib/url-rules.js             # AIOFF.urlRules: isGoogleSearchUrl, aiModeRedirect, webOnlyRedirect
  lib/detect-google.js         # AIOFF.detectGoogle: findAiOverviews, findAiModeEntryPoints
  lib/detect-youtube.js        # AIOFF.detectYouTube: findShortsShelves, findShortsNavEntries
  lib/hider.js                 # AIOFF.hider: hideAll, unhideAll, watch
  lib/links.js                 # AIOFF.links: REPO_URL, NEW_ISSUE_URL, STORE_SUPPORT_URL, PRIVACY_URL, SIGNUP_URL
  lib/settings-form.js         # AIOFF.settingsForm: render (shared by popup + options)
  lib/share-card.js            # AIOFF.shareCard: shareText, draw
  content/google.js            # glue for Google pages
  content/youtube.js           # glue for YouTube pages
  rules/ai-mode.json           # DNR static ruleset "ai-mode"
  rules/web-only.json          # DNR static ruleset "web-only"
  popup/popup.html popup.js popup.css
  options/options.html options.js
  welcome/welcome.html welcome.js
  icons/icon16.png icon32.png icon48.png icon128.png
tests/
  helpers/load.js              # loads extension/lib files into globalThis for tests; makeDom(html)
  helpers/fake-storage.js      # in-memory {get,set} matching chrome.storage.local promise API
  fixtures/google/*.html  fixtures/youtube/*.html
  *.test.js
  e2e/live.mjs                 # Playwright live check (not run by npm test)
scripts/
  gen-google-domains.mjs       # dev-time: writes lib/google-domains.js, manifest hosts/matches, DNR requestDomains
  reduce-fixture.js            # in-page reducer pasted into a live page to produce a small fixture
  render-icons.mjs             # Playwright renders icons/icon.svg to PNGs
  package.ps1                  # zips extension/ to dist/ai-off-switch-<version>.zip
docs/store-listing.md  PRIVACY.md  README.md  LICENSE  .gitignore  package.json
```

Loading convention (all `extension/lib/*.js`): classic script, no `import`/`export`, first line `globalThis.AIOFF = globalThis.AIOFF || {};`, then `AIOFF.<module> = { ... }`. DOM functions take a `root` (`Document | Element`) argument and never touch the global `document`, so tests pass a jsdom document. Storage functions take an `area` with `get(keys) → Promise<object>` and `set(obj) → Promise<void>`.

---

### Task 1: Project scaffold, manifest, guard tests

**Files:**
- Create: `package.json`, `.gitignore`, `LICENSE` (MIT), `README.md` (one-paragraph stub), `extension/manifest.json`, `extension/lib/ns.js`, `extension/lib/google-domains.js`, `scripts/gen-google-domains.mjs`, `tests/helpers/load.js`
- Test: `tests/manifest.test.js`, `tests/no-network.test.js`

**Interfaces:**
- Produces: `AIOFF.GOOGLE_DOMAINS: string[]` (e.g. `"google.com"`, `"google.co.in"`); `tests/helpers/load.js` exports `loadLib(...names: string[]): void` (evaluates `extension/lib/<name>.js` in order, always `ns` first) and `makeDom(html: string): Document` (jsdom).

- [ ] **Step 1: Init repo and package**
  `git init`; `package.json` with `"type": "module"`, `"private": true`, scripts `"test": "node --test tests/"`, `"e2e": "node tests/e2e/live.mjs"`, devDependencies `jsdom`, `playwright`. `.gitignore`: `node_modules/`, `dist/`. Run `npm install`. Expected: installs without error.

- [ ] **Step 2: Generate the Google domain list**
  `scripts/gen-google-domains.mjs` reads the list Google publishes at `https://www.google.com/supported_domains` (dev-time only; save a copy to `scripts/google-supported-domains.txt` and commit it so regeneration works offline), strips leading dots, and writes:
  - `extension/lib/google-domains.js` → `AIOFF.GOOGLE_DOMAINS = [...]`
  - `manifest.host_permissions` → `https://www.<d>/*` for each domain, plus `https://www.youtube.com/*`
  - `content_scripts[0].matches` → `https://www.<d>/*` for each domain (match patterns include the query string, so `/` alone would miss `/?hl=en`; the content script exits early unless the path is `/`, `/webhp` or `/search`)
  - `rules/*.json` `condition.requestDomains` → `www.<d>` for each domain (only if those files exist; Task 3 re-runs the script)
  Run: `node scripts/gen-google-domains.mjs`. Expected: `google.com` and `google.co.in` present; ~190 entries.

- [ ] **Step 3: Write manifest**
  `manifest_version: 3`, `name: "AI Off Switch"`, `version: "1.0.0"`, `minimum_chrome_version: "138"`, `permissions: ["storage", "declarativeNetRequest", "activeTab"]`, `background.service_worker: "background.js"`, `action.default_popup: "popup/popup.html"`, `options_page: "options/options.html"`, `declarative_net_request.rule_resources`: `ai-mode` (`rules/ai-mode.json`, enabled true) and `web-only` (`rules/web-only.json`, enabled false). Content scripts:
  - Google: matches from Step 2, `run_at: "document_start"`, js `lib/ns.js, lib/google-domains.js, lib/strings.js, lib/settings.js, lib/url-rules.js, lib/detect-google.js, lib/hider.js, content/google.js`
  - YouTube: `https://www.youtube.com/*`, `run_at: "document_start"`, js `lib/ns.js, lib/settings.js, lib/detect-youtube.js, lib/hider.js, content/youtube.js`
  Create empty placeholder files for every path the manifest names so it loads; later tasks fill them. Also create `extension/lib/links.js` with the five constants from Task 8's Interfaces, all set to `""`.

- [ ] **Step 4: Write failing guard tests**
  `tests/manifest.test.js`:
  - `permissions are exactly storage, declarativeNetRequest and activeTab`
  - `host_permissions are only google search domains and www.youtube.com` (every entry matches `^https://www\.google\.[a-z.]+/\*$` or equals `https://www.youtube.com/*`; contains `https://www.youtube.com/*`; no `<all_urls>`, no `m.youtube.com`)
  - `every file referenced by the manifest exists`
  - `no remote URLs in manifest` (no `http` in `content_security_policy`, icons, or scripts)
  `tests/no-network.test.js`:
  - `shipped code makes no network calls`: scan every `.js` and `.html` under `extension/`; fail on `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `importScripts('http`, `<script src="http`, `<link href="http`, `@import url(http`, `src="http`.
  - `only allowed external URLs appear`: every `https?://` literal in `extension/` outside `manifest.json`, `lib/google-domains.js` and `lib/links.js` itself is a failure; pages and scripts must reference URLs through `AIOFF.links` constants. (Until Task 8 the constants are empty strings.)

- [ ] **Step 5: Run tests**
  Run: `npm test`. Expected: all pass (fix manifest until they do).

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "scaffold MV3 extension, manifest and guard tests"`

---

### Task 2: Settings, counter, rulesets, service worker

**Files:**
- Create: `extension/lib/settings.js`, `extension/lib/counter.js`, `extension/lib/rulesets.js`, `extension/background.js`, `tests/helpers/fake-storage.js`
- Test: `tests/settings.test.js`, `tests/counter.test.js`, `tests/rulesets.test.js`

**Interfaces:**
- Produces:
  - `AIOFF.settings.DEFAULTS = { paused: false, googleHideOverview: true, googleAiModeOff: true, googleWebOnly: false, youtubeHideShorts: true }` (frozen)
  - `AIOFF.settings.load(area) → Promise<Settings>` (stored values over DEFAULTS; unknown keys dropped; stored under key `"settings"`)
  - `AIOFF.settings.save(area, patch) → Promise<Settings>` (merges, ignores unknown keys and non-boolean values, returns full settings)
  - `AIOFF.counter.KINDS = ["aiOverview", "aiMode", "shorts"]`
  - `AIOFF.counter.addCount(area, kind, n, now = new Date()) → Promise<void>` (daily buckets under key `"counts"` as `{ "YYYY-MM-DD": { aiOverview, aiMode, shorts } }`, local date; drops buckets older than 14 days; ignores unknown kind or `n <= 0`)
  - `AIOFF.counter.weekStats(area, now = new Date()) → Promise<{ aiOverview, aiMode, shorts, headline }>` (sum of today + previous 6 days; `headline = aiOverview + aiMode`)
  - `AIOFF.rulesets.rulesetsFor(settings) → { enableRulesetIds: string[], disableRulesetIds: string[] }` (`"ai-mode"` on iff `!paused && googleAiModeOff`; `"web-only"` on iff `!paused && googleWebOnly`)
  - Messages to background: `{ type: "count", kind: string, n: number }`.
  - `tests/helpers/fake-storage.js` exports `fakeStorage(initial = {}) → { get, set, data }`.

- [ ] **Step 1: Write failing tests**
  - settings: `load returns DEFAULTS on empty storage`; `save merges and persists`; `save ignores unknown keys and non-booleans`.
  - counter: `addCount creates today bucket`; `weekStats sums last 7 days only` (bucket 7 days ago excluded); `old buckets pruned after 14 days`; `headline is aiOverview + aiMode`; `unknown kind ignored`.
  - rulesets: `defaults enable ai-mode only`; `web-only enabled when googleWebOnly`; `paused disables all rulesets` (both ids in `disableRulesetIds`).

- [ ] **Step 2: Run to verify they fail**
  Run: `npm test`. Expected: FAIL, `AIOFF.settings` undefined.

- [ ] **Step 3: Implement `settings.js`, `counter.js`, `rulesets.js`**

- [ ] **Step 4: Implement `background.js`**
  `importScripts("lib/ns.js", "lib/settings.js", "lib/counter.js", "lib/rulesets.js")`. On `runtime.onInstalled` with `reason === "install"`: save DEFAULTS, open `welcome/welcome.html` in a new tab. On install/startup and on `storage.onChanged` for `"settings"`: apply `rulesetsFor` via `chrome.declarativeNetRequest.updateEnabledRulesets`. On `runtime.onMessage` `{type:"count"}`: `addCount(chrome.storage.local, kind, n)`. Background is the only writer of `"counts"` (avoids races between tabs).

- [ ] **Step 5: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "add settings, weekly counter, ruleset toggling and service worker"`

---

### Task 3: URL rules and redirect rulesets

**Files:**
- Create: `extension/lib/url-rules.js`, `extension/rules/ai-mode.json`, `extension/rules/web-only.json`
- Test: `tests/url-rules.test.js`, `tests/dnr-rules.test.js`

**Interfaces:**
- Consumes: `AIOFF.GOOGLE_DOMAINS`.
- Produces: `AIOFF.urlRules.isGoogleSearchUrl(href) → boolean`; `aiModeRedirect(href) → string | null`; `webOnlyRedirect(href) → string | null`.

- [ ] **Step 1: Write failing tests** (`url-rules.test.js`, table-driven)
  - `aiModeRedirect` swaps udm=50 for udm=14: `https://www.google.com/search?q=x&udm=50` → `https://www.google.com/search?q=x&udm=14`; `https://www.google.co.in/search?udm=50&q=a+b&aep=1` → same URL with `udm=14` (other params kept).
  - `aiModeRedirect with no query goes to homepage`: `https://www.google.com/search?udm=50` → `https://www.google.com/`.
  - `aiModeRedirect ignores non-AI-mode`: `...search?q=x`, `...search?q=x&udm=14` → `null`.
  - `webOnlyRedirect adds udm=14 to plain searches`: `https://www.google.com/search?q=x` → `https://www.google.com/search?q=x&udm=14`.
  - `webOnlyRedirect leaves tbm/udm searches alone`: `&tbm=isch`, `&tbm=nws`, `&udm=2`, `&udm=7`, `&udm=14`, `&udm=50` → `null`.
  - `no loop`: `webOnlyRedirect(webOnlyRedirect(u))` is `null`; `aiModeRedirect(aiModeRedirect(u))` is `null`.
  - `non-search and lookalike hosts ignored`: `https://www.google.com/`, `https://www.google.com/maps?q=x`, `https://www.google.evil.com/search?q=x&udm=50`, `https://google.com.evil.io/search?q=x` → `null` for both functions.
  `dnr-rules.test.js`:
  - `ai-mode rule`: one rule, priority 3, `resourceTypes ["main_frame"]`, `requestDomains` equals `www.`+each `GOOGLE_DOMAINS`, `regexFilter` compiles as JS RegExp and matches `https://www.google.com/search?q=x&udm=50` but not `...&udm=14`; action `redirect.transform.queryTransform.addOrReplaceParams` = `[{key:"udm", value:"14"}]`.
  - `web-only rules`: an `allow` rule priority 2 whose regex matches any URL with `[?&](udm|tbm)=`, and a `redirect` rule priority 1 adding `udm=14` to `/search?` URLs; both `main_frame`, same `requestDomains`.
  - `ai-mode priority beats web-only allow` (3 > 2).

- [ ] **Step 2: Run to verify they fail**
  Run: `npm test`. Expected: FAIL.

- [ ] **Step 3: Implement `url-rules.js` and the two JSON rulesets**
  Use `URL`/`URLSearchParams`. Host check: hostname is `www.` + a member of `GOOGLE_DOMAINS` exactly, path `/search`. Then re-run `node scripts/gen-google-domains.mjs` so `requestDomains` is filled.

- [ ] **Step 4: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 5: Commit**
  `git add -A && git commit -m "add AI Mode and web-only redirect rules"`

---

### Task 4: Google detection (live fixtures first)

**Files:**
- Create: `scripts/reduce-fixture.js`, `tests/fixtures/google/serp-en-overview.html`, `serp-hi-overview.html`, `serp-de-overview.html`, `serp-en-no-overview.html`, `serp-en-organic-mentions.html`, `home-en.html`, `extension/lib/strings.js`, `extension/lib/detect-google.js`
- Test: `tests/detect-google.test.js`

**Interfaces:**
- Produces:
  - `AIOFF.strings = { aiOverview: string[], aiMode: string[] }` (English + Hindi exact labels as Google renders them, captured in Step 2)
  - `AIOFF.detectGoogle.findAiOverviews(root) → Element[]` — the outermost block in the results column that holds an AI Overview
  - `AIOFF.detectGoogle.findAiModeEntryPoints(root) → Element[]` — AI Mode tab/button/link elements to hide

- [ ] **Step 1: Write `scripts/reduce-fixture.js`**
  A function to run inside a live page (via the browser tool's JS execution) that clones `document.documentElement`, removes `script`, `style`, `link`, `noscript` elements, `svg` children, `img` `src`, inline `style` attributes and all `data-*` attributes; keeps tag names, `id`, `class`, `role`, `aria-*`, `href`, `jsname`, and text; and keeps at most 3 organic results in `#rso`. Returns the HTML string. Fixtures must be small (< 150 KB) and contain no personal data.

- [ ] **Step 2: Capture fixtures from live Google (India)**
  Use the built-in browser. Queries that usually show an AI Overview: "how does photosynthesis work", "how to boil eggs". Capture: English UI (`hl=en`), Hindi UI (`hl=hi`), German UI (`hl=de`, for the unknown-language test), one query without an AI Overview, and the Google homepage (`hl=en`, has the AI Mode button). Record the exact visible AI Overview and AI Mode labels in English and Hindi into `strings.js`. If Google shows a CAPTCHA or consent wall, stop and ask the owner; never bypass it.
  Hand-make `serp-en-organic-mentions.html`: copy `serp-en-no-overview.html` and change one organic result's title to "Google AI Overview explained" and its snippet to mention "AI Mode".

- [ ] **Step 3: Write failing tests**
  - `finds the AI Overview block (en)` and `(hi)`: exactly 1 element; it contains the label text; it does not contain any organic result link (`#rso a h3` of real results).
  - `no overview page: nothing found`.
  - `keeps organic result titled AI Overview`: `serp-en-organic-mentions.html` → `findAiOverviews` returns `[]`, `findAiModeEntryPoints` returns no element inside `#rso`.
  - `unknown language: no overview hidden, udm=50 link still hidden` (`serp-de-overview.html`): `findAiOverviews` → `[]`; `findAiModeEntryPoints` → ≥1, each has `href` containing `udm=50` or is its tab wrapper.
  - `finds AI Mode tab on results page` and `finds AI Mode button on homepage` (en).
  - `never returns an element that contains another search tab`: no returned element contains an `a[href]` lacking `udm=50` (protects All/Images/News tabs).

- [ ] **Step 4: Run to verify they fail**
  Run: `node --test tests/detect-google.test.js`. Expected: FAIL.

- [ ] **Step 5: Implement `detect-google.js`**
  AI Overview: find elements whose own trimmed text exactly equals a label in `AIOFF.strings.aiOverview` (heading-like: role `heading`, `h1`–`h3`, or `div`/`span` whose text is only the label); climb ancestors to the one whose parent is the results column container (the nearest of `#rso`, `#center_col`, `[role="main"]`); **reject** the candidate if it is inside an organic result (an ancestor contains a `h3` inside an `a[href]` that isn't the label itself) or if it contains 2+ organic result links. AI Mode: elements `a[href*="udm=50"]`, or `a`/`button`/`[role=link]`/`[role=tab]` whose accessible name equals an `AIOFF.strings.aiMode` label; return the element (or its `[role=listitem]` wrapper if the wrapper contains nothing else interactive); skip anything inside `#rso`.

- [ ] **Step 6: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 7: Commit**
  `git add -A && git commit -m "add Google AI Overview and AI Mode detection with fixtures"`

---

### Task 5: Hider and Google content script

**Files:**
- Create: `extension/lib/hider.js`, `extension/content/google.js`
- Test: `tests/hider.test.js`

**Interfaces:**
- Consumes: `AIOFF.settings.load`, `AIOFF.urlRules.aiModeRedirect`, `AIOFF.urlRules.webOnlyRedirect`, `AIOFF.detectGoogle.*`.
- Produces:
  - `AIOFF.hider.hideAll(elements, kind) → number` — sets `style.display = "none"` with `important` and `data-aioff-hidden="<kind>"`; returns how many were **newly** hidden (already-hidden elements count 0)
  - `AIOFF.hider.unhideAll(root, kind) → void` — restores only elements with that kind
  - `AIOFF.hider.watch(root, onScan, { intervalMs = 150 } = {}) → () => void` — calls `onScan()` once now, then at most once per `intervalMs` after DOM mutations; returns a stop function

- [ ] **Step 1: Write failing tests** (jsdom)
  - `hideAll hides and marks`; `hideAll returns only newly hidden count` (second call on same elements → 0); `unhideAll restores only that kind`; `watch rescans after mutation and throttles` (append 10 nodes in one tick → `onScan` called ≤ 2 times); `stop() ends scanning`.

- [ ] **Step 2: Run to verify they fail**
  Run: `node --test tests/hider.test.js`. Expected: FAIL.

- [ ] **Step 3: Implement `hider.js`**

- [ ] **Step 4: Implement `content/google.js`**
  On load: exit unless `location.pathname` is `/`, `/webhp` or `/search`. Read settings. If `paused`, do nothing. Redirect fallback: on start and on every scan, if `href` changed, compute `aiModeRedirect` (when `googleAiModeOff`) then `webOnlyRedirect` (when `googleWebOnly`); if non-null, `location.replace(it)`. Scan: if `googleHideOverview` → `hideAll(findAiOverviews(document), "aiOverview")`; if `googleAiModeOff` → `hideAll(findAiModeEntryPoints(document), "aiMode")`. Send `{type:"count", kind, n}` for each `n > 0`. On `storage.onChanged` of `"settings"`: reload settings; `unhideAll` kinds whose switch turned off (all kinds if paused); rescan.

- [ ] **Step 5: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "add hider and Google content script"`

---

### Task 6: YouTube Hide Shorts

**Files:**
- Create: `tests/fixtures/youtube/home.html`, `search.html`, `subscriptions.html`, `mixed-shelf.html`, `extension/lib/detect-youtube.js`, `extension/content/youtube.js`
- Test: `tests/detect-youtube.test.js`

**Interfaces:**
- Consumes: `AIOFF.settings.load`, `AIOFF.hider.*`.
- Produces: `AIOFF.detectYouTube.findShortsShelves(root) → Element[]`; `AIOFF.detectYouTube.findShortsNavEntries(root) → Element[]`.

- [ ] **Step 1: Capture fixtures**
  Built-in browser, logged out, `www.youtube.com` home, a search ("cooking"), and subscriptions page if reachable logged out (else hand-make it from home). Reduce with `scripts/reduce-fixture.js` (keep the shelf elements and the left guide). Hand-make `mixed-shelf.html`: one section with both `/shorts/` and `/watch?v=` links, and one regular video titled "My Shorts collection" with a `/watch?v=` link.

- [ ] **Step 2: Write failing tests**
  - `finds Shorts shelf on home`, `on search`; `finds Shorts entry in left menu and mini menu` (entry whose link is `/shorts` or whose label is "Shorts").
  - `mixed shelf stays`: a section with any `/watch?v=` video link is not returned.
  - `video titled Shorts stays`.

- [ ] **Step 3: Run to verify they fail**
  Run: `node --test tests/detect-youtube.test.js`. Expected: FAIL.

- [ ] **Step 4: Implement `detect-youtube.js` and `content/youtube.js`**
  Shelf rule: a section element (YouTube shelf/section custom elements as hints, e.g. `ytd-rich-shelf-renderer`, `ytd-reel-shelf-renderer`, `ytd-rich-section-renderer`, `grid-shelf-view-model`) that contains ≥1 `a[href^="/shorts/"]` and zero `a[href^="/watch"]`. Return the outermost such section. Nav: the guide entry element (`ytd-guide-entry-renderer`, `ytd-mini-guide-entry-renderer` as hints) containing `a[href="/shorts"]` or labelled "Shorts". Content script mirrors Task 5: `youtubeHideShorts` and `paused` gate, kind `"shorts"`, count messages, `storage.onChanged` restore. YouTube is a single-page app: `hider.watch` on `document.documentElement` covers navigation.

- [ ] **Step 5: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "hide YouTube Shorts shelves and menu entry"`

---

### Task 7: Popup, options page, share card

**Files:**
- Create: `extension/lib/settings-form.js`, `extension/lib/share-card.js`, `extension/popup/popup.html`, `popup.js`, `popup.css`, `extension/options/options.html`, `options.js`
- Test: `tests/settings-form.test.js`, `tests/share-card.test.js`

**Interfaces:**
- Consumes: `AIOFF.settings.*`, `AIOFF.counter.weekStats`, `AIOFF.links.*` (Task 8 fills values; empty string = hide that link).
- Produces:
  - `AIOFF.settingsForm.render(container, settings, onChange) → void` — one labelled checkbox switch per key, in this order and with this copy:
    - `paused` — "Pause everywhere"
    - `googleHideOverview` — "Hide AI Overview"
    - `googleAiModeOff` — "Turn off AI Mode"
    - `googleWebOnly` — "Web results only"
    - `youtubeHideShorts` — "Hide Shorts"
    `onChange(key, boolean)` on toggle.
  - `AIOFF.shareCard.shareText(stats) → string` — `"I hid ${stats.headline} AI answers from Google this week."` (`headline === 1` → "1 AI answer")
  - `AIOFF.shareCard.draw(canvas, stats) → void` — 1200×630 card: shareText, "AI Off Switch — free & open source", breakdown line `"${aiOverview} AI Overviews · ${aiMode} AI Mode links · ${shorts} Shorts shelves"`.

- [ ] **Step 1: Write failing tests**
  - `render creates five switches in order with labels`; `toggle calls onChange with key and checked`; `render reflects settings values`.
  - `shareText pluralises`; `shareText uses headline only`.

- [ ] **Step 2: Run to verify they fail**
  Run: `npm test`. Expected: FAIL.

- [ ] **Step 3: Implement `settings-form.js`, `share-card.js`**

- [ ] **Step 4: Build popup and options**
  Popup: headline "Hid {headline} AI answers this week" (from `weekStats`), breakdown line, the settings form, **Share** button (draws to an offscreen canvas; offers "Download image" via a `blob:` URL `a[download]` and "Copy image" via `navigator.clipboard.write`), **Something broke?** section with the two routes from spec goal 11 (GitHub issue link with an "include this page's address" checkbox that appends the active tab URL to the issue body only when ticked, read with `chrome.tabs.query({active:true, currentWindow:true})` after the click, which `activeTab` allows; store Support link), and an "Options" link (`chrome.runtime.openOptionsPage()`). Options page: same form, trust statement (spec "Intent and why" promise, plain words), links to source code and privacy policy. Pages load scripts with `<script src>` (classic, same lib files).

- [ ] **Step 5: Run tests**
  Run: `npm test`. Expected: PASS (including `no-network.test.js`).

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "add popup, options page and local share card"`

---

### Task 8: Welcome page and links

**Files:**
- Create/modify: `extension/lib/links.js`, `extension/welcome/welcome.html`, `welcome.js`
- Test: extend `tests/no-network.test.js` (already checks links), `tests/manifest.test.js` (welcome page exists)

**Interfaces:**
- Produces: `AIOFF.links = { REPO_URL, NEW_ISSUE_URL, STORE_SUPPORT_URL, PRIVACY_URL, SIGNUP_URL }` — strings; empty string means "not yet known, hide the link". Ask the owner for the GitHub repo URL and email sign-up page before release (Task 10); until then leave empty.

- [ ] **Step 1: Verify Chrome's own AI settings live**
  Check Chrome's current help pages for: turning off Gemini in Chrome, AI Mode in the address bar, and the side panel; note the exact menu path and any enterprise policy name for address-bar AI Mode. Write the steps into the welcome page as a three-item checklist. If a step cannot be confirmed from an official Google page, leave it out rather than guess. Any help-page link the checklist uses becomes an extra `AIOFF.links` constant (e.g. `HELP_GEMINI_URL`) so the no-network URL test still passes.

- [ ] **Step 2: Build welcome page**
  Sections: what it does (the four Stage 1 switches), the trust promise (open source, no network calls, no analytics, only Google Search and YouTube), the Chrome AI checklist, optional email sign-up link (hidden when `SIGNUP_URL` is empty), link to options.

- [ ] **Step 3: Run tests**
  Run: `npm test`. Expected: PASS.

- [ ] **Step 4: Commit**
  `git add -A && git commit -m "add welcome page with Chrome AI settings checklist"`

---

### Task 9: Live end-to-end check

**Files:**
- Create: `tests/e2e/live.mjs`

- [ ] **Step 1: Write `live.mjs`**
  Playwright `chromium.launchPersistentContext` with a temp profile, `headless: false`, args `--disable-extensions-except=<abs extension path>` and `--load-extension=<abs extension path>` (bundled Chromium; branded Chrome no longer accepts `--load-extension`). Checks, each printed PASS/FAIL:
  1. Google `https://www.google.com/search?q=how+does+photosynthesis+work&hl=en` → if an element with label "AI Overview" exists, it is inside `[data-aioff-hidden="aiOverview"]`; no visible AI Mode tab.
  2. `https://www.google.com/search?q=test&udm=50` → final URL has `udm=14`.
  3. Same as 1 with `hl=hi`.
  4. YouTube home → no visible element matching the Shorts shelf rule; at least one regular video visible.
  5. Turn `googleHideOverview` off via the extension's options page → reload search → AI Overview visible again.
  If a CAPTCHA or consent page appears, print "BLOCKED: <url>" and stop; never bypass.

- [ ] **Step 2: Run it**
  Run: `npm run e2e`. Expected: all PASS, or BLOCKED reported to the owner.

- [ ] **Step 3: Manual check in the owner's Chrome**
  Ask the owner to load `extension/` unpacked at `chrome://extensions` (Developer mode → Load unpacked) and try Google and YouTube. Record anything that looks wrong as a failing fixture test before fixing it.

- [ ] **Step 4: Commit**
  `git add -A && git commit -m "add live end-to-end check"`

---

### Task 10: Icons, docs, packaging

**Files:**
- Create: `extension/icons/icon.svg`, `scripts/render-icons.mjs`, `extension/icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`, `PRIVACY.md`, `docs/store-listing.md`, `scripts/package.ps1`; modify `README.md`, `extension/manifest.json` (`icons`, `action.default_icon`), `extension/lib/links.js`
- Test: `tests/package.test.js`

- [ ] **Step 1: Icons**
  Simple SVG: a power-switch glyph in the "off" position with "AI". `render-icons.mjs` opens the SVG in Playwright and screenshots it at 16/32/48/128. Add to manifest.

- [ ] **Step 2: Docs**
  `README.md`: what it does, the trust promise, how to verify it (no network test, read the source), how to load unpacked, how to run tests. `PRIVACY.md`: "AI Off Switch collects no data. Settings and counts stay in your browser's local storage." plus the user-clicked links list. `docs/store-listing.md`: name, short description (≤132 chars), description using "hide AI Overview", "turn off AI Mode", "remove AI from Google", "hide YouTube Shorts" each ≤ 4 times, single purpose statement "Remove AI and clutter from Google Search and YouTube.", permission justifications for `storage`, `declarativeNetRequest`, each host.

- [ ] **Step 3: Fill links**
  Ask the owner for the GitHub repo URL and sign-up page; set `REPO_URL`, `NEW_ISSUE_URL` (`<repo>/issues/new`), `PRIVACY_URL` (`<repo>/blob/main/PRIVACY.md`). `STORE_SUPPORT_URL` stays empty until the store listing exists (fill in v1.0.1).

- [ ] **Step 4: Write failing package test**
  `tests/package.test.js`: `package contains only extension files` — after running `scripts/package.ps1`, the zip in `dist/` has `manifest.json` at its root and no `node_modules`, `tests`, `scripts`, `.git` entries; version in zip name equals manifest version.

- [ ] **Step 5: Implement `package.ps1`**
  `Compress-Archive -Path extension\* -DestinationPath dist\ai-off-switch-<version>.zip -Force` (version read from `extension/manifest.json`).

- [ ] **Step 6: Run everything**
  Run: `powershell -File scripts/package.ps1; npm test`. Expected: PASS; zip present in `dist/`.

- [ ] **Step 7: Commit**
  `git add -A && git commit -m "add icons, docs, store listing and packaging"`

---

## Out of scope for this plan

Stage 2 (v1.1): YouTube AI label banner, channel block, remember AI channels (spec goals 4–6). Store submission itself is the owner's action (developer account, payment, listing upload).
