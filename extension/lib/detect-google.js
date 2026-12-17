// Finds Google's AI features on a page by visible text, ARIA and URL parameters.
// Rule of thumb: if unsure, return nothing. A wrong hide is worse than a missed one.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.detectGoogle = (() => {
  const HEADING = "[role=heading], h1, h2, h3";
  const INTERACTIVE = "a, button, [role=link], [role=tab], [role=button]";
  const COLUMN = "#rso, #center_col, [role=main]";
  const AI_MODE_HREF = /[?&]udm=50(?:&|#|$)/;

  const norm = (s) => (s || "").replace(/[\s\u00a0]+/g, " ").trim().normalize("NFC");
  const nameOf = (el) => norm(el.getAttribute("aria-label")) || norm(el.textContent);
  const isAiModeLink = (el) => el.matches("a[href]") && AI_MODE_HREF.test(el.getAttribute("href"));

  /** The outermost block holding an AI Overview, next to (never inside) the organic results. */
  function findAiOverviews(root, labels = AIOFF.strings.aiOverview) {
    const wanted = new Set(labels.map(norm));
    const found = new Set();
    for (const heading of root.querySelectorAll(HEADING)) {
      if (!wanted.has(norm(heading.textContent))) continue;
      if (heading.closest("a, #rso")) continue; // a result title or anything inside organic results
      let block = heading;
      let parent = heading.parentElement;
      while (parent && !parent.matches(COLUMN)) {
        block = parent;
        parent = parent.parentElement;
      }
      if (!parent || block === heading) continue;
      if (block.querySelector("#center_col, #rso, a h3, h3 a, textarea, input")) continue;
      found.add(block);
    }
    return [...found];
  }

  /** AI Mode tabs, buttons and links (the tab's list item when it holds nothing else). */
  function findAiModeEntryPoints(root, labels = AIOFF.strings.aiMode) {
    const wanted = new Set(labels.map(norm));
    const found = new Set();
    for (const el of root.querySelectorAll(INTERACTIVE)) {
      if (!(isAiModeLink(el) || wanted.has(nameOf(el)))) continue;
      if (el.closest("#rso") || el.querySelector("textarea, input")) continue;
      let target = el;
      const item = el.closest("[role=listitem]");
      if (item) {
        const others = [...item.querySelectorAll(INTERACTIVE)].filter((x) => x !== el && !el.contains(x));
        if (others.length === 0) target = item;
      }
      found.add(target);
    }
    // If one target sits inside another, keep only the outer one.
    return [...found].filter((t) => ![...found].some((o) => o !== t && o.contains(t)));
  }

  return { findAiOverviews, findAiModeEntryPoints };
})();
