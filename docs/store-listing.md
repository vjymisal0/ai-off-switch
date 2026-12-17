# Store listing: AI Off Switch

Copy for the Chrome Web Store and Microsoft Edge Add-ons. Same package for both.
Keep each search phrase to at most four uses in the description (store rule on keyword repetition).

## Name

AI Off Switch

## Short description

Hide AI Overview and turn off AI Mode in Google Search, and hide YouTube Shorts. No tracking, no data collected, open source.

## Category

Productivity

## Single purpose

Remove AI and clutter from Google Search and YouTube.

## Description

AI Off Switch removes the AI that Google adds to Search, and the Shorts clutter on YouTube. It works as soon as you install it.

What it does
• Hide AI Overview: the AI summary above Google results is removed. Your normal results stay.
• Turn off AI Mode: the AI Mode tab and buttons are hidden, and AI Mode links open normal web results instead.
• Web results only (optional): plain searches open Google's Web tab, with links only.
• Hide YouTube Shorts: Shorts shelves, single Shorts in results, and the Shorts menu entry are removed.
• Pause everything with one switch, or turn each feature on and off from the toolbar.
• See how many AI answers were hidden this week, and save or copy a share card. The card is drawn on your computer. Nothing is uploaded.

Why you can trust it
• No data collected. No analytics, no tracking, no ads.
• It never connects to the internet on its own: no remote code, no rules downloaded later.
• It runs only on Google Search and YouTube.
• Open source: anyone can read the code and check these promises.

Languages: AI Overview hiding works with Google in English and Hindi today. AI Mode is turned off in every language.

Something broke? Open the toolbar popup and use "Something broke?" to report it.

Remove AI from Google Search without changing your browser or your search engine.

## Permission justifications

- **storage**: saves your switch settings and the daily counts behind the weekly total in chrome.storage.local, in this browser only. Nothing is synced or uploaded.
- **declarativeNetRequest**: static rules shipped in the package send Google AI Mode searches (udm=50) to normal web results (udm=14) and, only when "Web results only" is on, add udm=14 to plain searches. No rules are downloaded.
- **activeTab**: used only when the user ticks "Include this page's address" in "Something broke?" and clicks "Report on GitHub", to put the current tab's address into the prefilled issue the user can review before sending.
- **Host permission, Google Search domains** (https://www.google.<country>/*, from Google's list of Search domains): to hide the AI Overview and AI Mode entry points on Google Search pages, and for the redirect rules.
- **Host permission, www.youtube.com**: to hide Shorts shelves and the Shorts menu entry.
- **Remote code**: none. All code is in the package.

## Data usage (store form)

Collects no user data. None of the data types apply.

Privacy policy URL: https://vjymisal0.github.io/ai-off-switch/privacy.html

Homepage URL: https://vjymisal0.github.io/ai-off-switch/

Support URL: https://github.com/vjymisal0/ai-off-switch/issues

## Images

In store/. Rebuild with: node scripts/render-store-assets.mjs

- Store icon: store-icon-128.png (96px artwork, 16px transparent padding)
- Small promo tile: promo-small-440x280.png
- Marquee promo tile: promo-marquee-1400x560.png
- Screenshots (1280×800): screenshot-1-popup.png, screenshot-2-settings.png, screenshot-3-share.png, screenshot-4-privacy.png

## Screenshot ideas for later (need a real Google page)

1. A Google results page with the AI Overview gone, popup open showing the weekly count.
2. The popup switches.
3. The share card.
4. YouTube search results without Shorts.
