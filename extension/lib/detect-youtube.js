// Finds YouTube Shorts in feeds by their links: a block is a Shorts block when it
// links to /shorts/ and to no normal /watch video. YouTube's element names are only
// used to pick which blocks to test, never as proof on their own.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.detectYouTube = (() => {
  const BLOCKS = [
    "ytd-rich-section-renderer",
    "ytd-rich-shelf-renderer",
    "ytd-reel-shelf-renderer",
    "grid-shelf-view-model",
    "ytd-shelf-renderer",
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
  ].join(", ");
  const NAV = "ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer";
  const NAV_LINK = "a[href='/shorts'], a[href='/shorts/'], a[title='Shorts']";
  const SHORT = "a[href^='/shorts/']";
  const VIDEO = "a[href^='/watch']";

  const isShortsOnly = (el) => el.querySelector(SHORT) !== null && el.querySelector(VIDEO) === null;

  /** Outermost feed blocks that hold only Shorts (shelves, and single Short items). */
  function findShortsShelves(root) {
    const hits = new Set([...root.querySelectorAll(BLOCKS)].filter(isShortsOnly));
    return [...hits].filter((el) => {
      for (let p = el.parentElement && el.parentElement.closest(BLOCKS); p; p = p.parentElement && p.parentElement.closest(BLOCKS)) {
        if (hits.has(p)) return false;
      }
      return true;
    });
  }

  /** The "Shorts" entries in the left menu and the mini menu. */
  function findShortsNavEntries(root) {
    return [...root.querySelectorAll(NAV)].filter(
      (el) => el.querySelector(NAV_LINK) !== null && el.querySelectorAll("a").length === 1
    );
  }

  /** Pages where Shorts in the feed are hidden: home, search, subscriptions, watch.
   *  Pages the user opened for Shorts (a channel Shorts tab, the Shorts player, history) are left alone. */
  function isFeedPage(href) {
    const { pathname } = new URL(href);
    return ["/", "/results", "/feed/subscriptions", "/watch"].includes(pathname.replace(/\/+$/, "") || "/");
  }

  return { findShortsShelves, findShortsNavEntries, isFeedPage };
})();
