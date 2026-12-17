# Privacy policy: AI Off Switch

Last updated: 17 December 2026

AI Off Switch collects no data. Settings and counts stay in your browser's local storage.

## What is stored, and where

- Your switch settings (five on/off values).
- Daily counts of hidden items for the last 14 days, used for the weekly total.

Both are kept in `chrome.storage.local` in your browser profile. They are not synced to your Google account and not sent to the developer or anyone else. Removing the extension deletes them.

## Network

The extension makes no network requests of its own. It has no analytics, no tracking, no ads and no remote code, and it downloads no rules after you install it. It changes Google Search and YouTube pages your browser has already loaded, and it sends AI Mode searches to normal Google results using rules shipped inside the extension.

## Share card

The share image is drawn on your computer. It leaves your computer only if you save or copy it and then share it yourself.

## Links you can click

These open in a new tab, and only when you click them:

- the source code on GitHub;
- "Report on GitHub" under "Something broke?": a prefilled GitHub issue with the extension version and your browser name and version. It includes the current tab's address only if you tick "Include this page's address". Nothing is sent until you submit the issue on GitHub yourself;
- the store listing's Support tab;
- the email sign-up page, if you choose to sign up;
- Google's help pages about Chrome's own AI settings (on the welcome page);
- this privacy policy.

Those sites have their own privacy policies.

## Permissions

- `storage`: keeps your settings and counts in this browser.
- `declarativeNetRequest`: rules inside the extension send AI Mode searches to normal results.
- `activeTab`: reads the current tab's address only when you ask for it to be included in a report.
- Access to Google Search domains and www.youtube.com: to hide the AI Overview, AI Mode entry points and Shorts on those sites. The extension cannot read any other site.

## Contact

Open an issue on the project's GitHub page.
