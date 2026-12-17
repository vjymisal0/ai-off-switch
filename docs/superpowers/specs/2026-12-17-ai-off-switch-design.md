# AI Off Switch — Design

Date: 2026-12-17
Status: final draft, awaiting owner approval (builder check done; staging decided)
Working name: **AI Off Switch** (final name left to the builder; see "Left to the builder")

## Intent and why

A desktop Chrome extension that turns off the AI that Google pushes into Google Search and the AI-labelled content on YouTube, for people who never asked for it.

It is the owner's **growth product**: the goal is many installs fast and an email list, not revenue. Revenue comes later from a second product (a local-first AI chat vault) in the second Chrome Web Store slot. So the core stays free, and every decision favours installs, good reviews, and low uninstalls.

Evidence behind it (see `reports/Chrome extension opportunities 2026.md`): "turn off AI" is the fastest-growing browsing complaint of 2026 (49k-upvote thread on DuckDuckGo's no-AI page; r/chrome users trading registry hacks to stop AI Mode; 215-upvote r/google post asking someone to automate the AI Overview workaround). Existing hiders are single-feature and top out around 10k–45k users. Nobody offers a trusted bundle for Google + YouTube.

**The trust promise is the product's marketing:** open source, no network calls of its own, no analytics, no remote code or remote rules, access only to Google Search and YouTube. Chrome Web Store badges failed (Featured/Verified extensions harvested AI chats from 8M+ users), so trust must be visible in the extension itself.

## Goals (v1)

### Google Search
1. **Hide AI Overview** on search result pages. Default: on.
2. **Turn off AI Mode.** One switch, two effects. Default: on.
   - **Hide AI Mode entry points** on Google pages: the "AI Mode" tab in the results tab bar, the AI Mode button on the Google homepage, and "Dive deeper in AI Mode" style links. Matched by text/ARIA (English + Hindi); if unsure, leave visible. Must never hide or break the other tabs (All, Images, News, Videos…). *(Builder-check call: a visible AI Mode tab that silently bounces users would read as broken in reviews.)*
   - **Redirect AI Mode pages to normal results.** AI Mode pages use the URL parameter `udm=50` (third-party sources agree; no official Google doc). When a Google search URL has `udm=50`, replace it with normal web results (`udm=14`) or the default results page. This also covers AI Mode reached from Chrome's address bar, because that opens a google.com URL.
3. **Web results only mode.** When on, plain searches (no `udm` and no `tbm` parameter) get `udm=14` added, so Google shows the "Web" tab: links only, no AI Overview, no widgets. Must not touch Images, News, Videos, Shopping, Maps or any search that already has a `udm`/`tbm`. Default: off.

### YouTube
4. **AI label banner on the watch page.** YouTube shows its "altered or synthetic content" label below the player (long videos) and as an overlay (Shorts), not on feed thumbnails (YouTube blog, May 2026). So v1 acts where the label is:
   - When a watch page or Short carries the label, show a small, clear banner: "YouTube labels this video as AI-generated." with two buttons: **Hide this channel everywhere** and **Skip** (go back / next Short).
   - Setting: on a labelled video, do nothing / show banner (default) / dim the player until clicked.
5. **Channel block.** A "Block channel" action, reachable from the watch page banner and from each video's menu in feeds. Blocked channels' videos are hidden in home, search, sidebar and subscriptions feeds, and in Shorts shelves/grids. **Not** in the swipe-through Shorts player in v1: there a video can only be skipped, not hidden, and auto-skip risks sound flashes and skip loops. On a labelled Short, the banner's **Skip** button is the manual way out. *(Builder-check call.)* List stored locally, editable in the options page, importable/exportable as a JSON file.
6. **Remember AI channels (opt-in prompt).** After the user meets labelled videos from the same channel twice, offer once: "Hide this channel's videos in your feeds?" Never auto-block without a click.
7. **Hide Shorts.** Hide Shorts shelves in home, search and subscriptions, and the Shorts entry in the left menu. Default: on. (Clutter, not AI; it is included because the research shows the same users ask for it. Listing purpose is framed as "remove AI and clutter from Google Search and YouTube" to stay within the single-purpose rule.)

### Across the extension
8. **Toolbar popup**: one on/off switch per feature above, a master pause switch, and the counter.
9. **Local counter**: "Hid 214 AI answers this week", stored only in `chrome.storage.local`. A **Share** button draws a card image locally (canvas) the user can download or copy. Nothing is uploaded. This is the built-in growth loop.
10. **Welcome page** on install:
    - what the extension does and the trust promise, in plain words;
    - a checklist for Chrome's own AI that an extension cannot change (Gemini in Chrome, AI Mode in the address bar, the side panel), with exact steps. The builder verifies current setting names and any Chrome policy for the address-bar AI Mode, because they change often;
    - an **optional** email sign-up link to an external page. The extension itself sends nothing; the link opens in a new tab only if clicked.
11. **"Something broke?" button** in the popup offers two routes, each opened in a new tab only on click:
    - a prefilled GitHub issue (page URL included only if the user ticks a box);
    - the Chrome Web Store listing's Support tab, for users without a GitHub account. No personal email address is published.
    No automatic reporting. *(Builder-check call.)*
12. **Options page**: all settings, blocked-channel list, import/export, links to source code and privacy policy.

## Non-goals (v1)

- Chrome on Android (no extension support).
- Gemini side panel, Chrome's own AI buttons, AI Mode inside Chrome's UI: an extension cannot hide browser UI. Covered by the welcome checklist only.
- Ad or tracker blocking (uBlock Origin Lite owns it; the store has rejected new ad blockers).
- Guessing whether text or images are AI-made. Only platform labels and user choices are used.
- LinkedIn, Reddit, Pinterest, X. (v2 candidates; LinkedIn last, it scans for extensions.)
- Persistent "zap any element" picker, "AI Overview sources" view (v2 candidates).
- Accounts, cloud sync, payments.
- Firefox and Safari builds (Edge Add-ons gets the same package at launch).

## Anti-goals (failure even if it works)

- **Any network request made by the extension itself** (fetch, XHR, beacon, remote image, font, script, rules list). Pages it modifies keep their own traffic; the extension adds none.
- Analytics or telemetry of any kind, including "anonymous" counts.
- Remote code or remotely fetched rules or selectors. Fixes ship as store updates only (owner's decision).
- Host access beyond Google Search domains and YouTube.
- Hiding things that are not AI or not what the user chose. **A false hide is worse than a missed hide**: when unsure, leave the element visible.
- Breaking Google or YouTube functionality (search tabs, video playback, comments, navigation).
- A paywall on anything listed in Goals.

## Constraints

- **Manifest V3**, current stable Chrome. Also loads unchanged on Microsoft Edge.
- **Permissions**: `storage`, `declarativeNetRequest` (for the `udm` redirects), host permissions only for Google Search domains and `www.youtube.com` (desktop only, so `m.youtube.com` is not needed). Google Search runs on ~190 country domains (google.com, google.co.in, google.de …); the manifest lists them explicitly rather than using `<all_urls>`. The install warning will read "Read and change your data on google.com, youtube.com and N other sites" — accepted.
- **Chrome Web Store policy**: single purpose (see goal 7 framing), "strictly necessary" data rule (we collect none), no remote code, keyword rules for the listing.
- **Store-update-only fixes**: fixes take 1–7 days to reach users. So detection must be built to break rarely (see Approaches) and the "Something broke?" path must be fast.
- **Owner is a solo developer** in India; tests from India will see Google's India experience (AI Overviews and AI Mode are live there).
- Google UI language varies (India users may use Hindi). Text-based detection must work at least in English and Hindi at launch; more languages are a builder call.
- AI Mode may also be entered by in-page navigation (clicking the "AI Mode" tab in results) that does not fire a full page request. The redirect must cover both full navigations and in-page URL changes.

## Approaches

### How fixes reach users (decided by owner)

| Option | Trade-off | Decision |
|---|---|---|
| **A. Store updates only**: all detection rules bundled in the extension | Fix lag 1–7 days; extension never connects anywhere — strongest trust claim | **Picked** |
| B. Daily public fix list fetched from GitHub | Fixes in hours; breaks the "never connects" promise; adds a reviewable-but-remote dependency | Rejected |

Owner chose A because the no-network promise is the main reason users will trust this over existing hiders.

### How elements are found (builder's call, stated here)

| Option | Trade-off | Decision |
|---|---|---|
| Google's/YouTube's internal class names | Easy, but they are obfuscated and change often | Rejected as primary |
| **Visible text, ARIA labels, roles, structure, URL parameters** (e.g. a block whose heading reads "AI Overview" / its Hindi equivalent) | Breaks less often; needs per-language strings | **Primary** |
| Class names as a secondary hint only | Combined with text/ARIA, never alone | Allowed |

URL-based features (goals 2, 3) use `declarativeNetRequest` plus a content-script fallback for in-page navigation. DOM features use content scripts with a `MutationObserver`, because both sites render dynamically.

### How the code is built (builder's call, stated here)

| Option | Trade-off | Decision |
|---|---|---|
| **Plain JavaScript, no build step, no runtime dependencies** | The code users install is byte-for-byte the repo source — easy to audit, part of the trust story | **Picked** |
| TypeScript + bundler (Vite/WXT) | Type safety; shipped code differs from source, adds build trust questions | Rejected |

Dev-only dependencies (test runner, DOM library for tests) are fine; none ship in the package.

## Testing (decided at design level)

- **Saved page snapshots**: HTML snapshots of real Google result pages (with and without AI Overview, English and Hindi, AI Mode) and YouTube pages (labelled long video, labelled Short, home feed, search, Shorts shelf). Detection code is tested against them with Node's built-in test runner and a DOM library. When Google changes, the first step of a fix is saving a new snapshot.
- **Live check** before each release on real Google and YouTube in a browser, from India.
- **No-network check**: a test that greps the shipped source for `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, remote `src`/`href` URLs, and fails if found (except the user-clicked links: GitHub issue, source code, email sign-up, privacy policy).

## Release

- **Two stages (owner's decision):**
  - **Stage 1 (v1.0):** goals 1, 2, 3 (Google), goal 7 (Hide Shorts), and 8–12 (popup, counter + share card, welcome page, "Something broke?", options page). Counter counts AI Overviews hidden, AI Mode entry points hidden/redirected, and Shorts shelves hidden.
  - **Stage 2 (v1.1, store update):** goals 4, 5, 6 (YouTube AI label banner, channel block, remember AI channels), plus their settings in popup/options.
  - Reason: get listed and gathering installs and reviews sooner; YouTube label work needs more live checking.
- Whatever the staging, the **first** submitted manifest already lists every host permission v1 needs (Google domains **and** `www.youtube.com`). Adding a host in a later update makes Chrome disable the extension for existing users until they re-approve, which silently loses users.
- Chrome Web Store + Microsoft Edge Add-ons, same package.
- Public GitHub repo (license: builder's call, MIT suggested), privacy policy page ("we collect nothing"), changelog that lists any permission change.
- Store listing built around real search phrases: "hide AI Overview", "turn off AI Mode", "remove AI from Google", "hide AI videos YouTube" — within the keyword-repetition limit.

## Left to the builder

- Final name, icon, colours, copy. (Check the Chrome Web Store for name collisions; an existing extension already redirects `udm=50` → `udm=14`.)
- File layout, module boundaries.
- Exact Hindi (and any other) strings for detection; extra languages beyond English + Hindi.
- Exact list of Google country domains (reuse a maintained list).
- Share-card visual design.
- Email sign-up provider and page (outside the extension).
- License (MIT suggested).
