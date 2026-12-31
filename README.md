# AI Off Switch

A Chrome extension that turns off the AI Google pushes into Search and hides YouTube Shorts.
It also works in Microsoft Edge.

- **Hide AI Overview** on Google results pages (on by default).
- **Turn off AI Mode**: hides the AI Mode tab and buttons, and sends AI Mode searches to normal web results (on by default).
- **Web results only**: plain searches open Google's Web tab, links only (off by default).
- **Hide Shorts** on YouTube: Shorts shelves, single Shorts in results, and the Shorts menu entry (on by default).
- **Pause everywhere**, a weekly count of what was hidden, and a share card drawn locally.

Detection works on Google in English and Hindi. In other languages AI Mode is still turned off (it is caught by its `udm=50` address), and the AI Overview is left alone rather than guessed at.

## The trust promise

- Open source.
- No network requests of its own: no analytics, no tracking, no remote code, no rules downloaded later.
- Settings and counts stay in `chrome.storage.local` in your browser.
- Access only to Google Search domains and `www.youtube.com`.

### Check it yourself

- `tests/no-network.test.js` fails the build if shipped code contains `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, remote script or style sources, or any web address outside `extension/lib/links.js` (user-clicked links) and `extension/lib/google-domains.js` (Google's Search domain list).
- `tests/manifest.test.js` pins the permissions to exactly `storage`, `declarativeNetRequest` and `activeTab`, and the hosts to Google Search and YouTube.
- The shipped code is plain JavaScript in `extension/` with no build step: what you read is what runs.

## Try it

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `extension` folder.
3. Search on Google, or open YouTube.

## Develop

Needs Node 24.

```powershell
npm install
npm test                 # unit tests against saved page snapshots (jsdom)
npm run e2e              # live check with Playwright on real Google and YouTube pages
npm run package          # builds dist/ai-off-switch-<version>.zip
```

`npm run e2e` opens a browser window. If Google or YouTube shows a CAPTCHA it prints `BLOCKED` and skips that site; it never tries to get past one.

GitHub Actions runs `npm test` on Windows for every pull request and push to `main`. The live check is not part of it.

### Release

Nothing is published automatically.

1. Raise `version` in `extension/manifest.json` and merge to `main` once the tests pass.
2. Run `npm run package`.
3. Upload the zip from `dist/` to the Chrome Web Store and Microsoft Edge Add-ons by hand. The listing text is in [docs/store-listing.md](docs/store-listing.md).

The [website](https://vjymisal0.github.io/ai-off-switch/) is the `site/` folder, served by GitHub Pages from the `gh-pages` branch. After changing `site/` on `main`, update that branch with `git subtree push --prefix site origin gh-pages`.

### Layout

- `extension/`: the shipped package. `lib/` holds the logic (detection, URL rules, settings, counter) as classic scripts on `globalThis.AIOFF`, shared by content scripts, pages, the service worker and the tests. `rules/` holds the static redirect rules.
- `tests/`: `node:test` suites. `tests/fixtures/` has trimmed snapshots of live Google and YouTube pages (no personal data).
- `scripts/`: dev-time tools: Google domain list generator, fixture capture and reducer, icon renderer, packager.

## Privacy

See [PRIVACY.md](PRIVACY.md).

## License

MIT. See [LICENSE](LICENSE).
