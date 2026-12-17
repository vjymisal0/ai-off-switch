// Hides and restores page elements, and rescans pages that keep changing.
// Hidden elements carry data-aioff-hidden="<kind>" so they can be restored by kind.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.hider = (() => {
  const ATTR = "data-aioff-hidden";
  const PREV = "data-aioff-prev-display";

  /** Hide elements; returns how many were not hidden before. */
  function hideAll(elements, kind) {
    let n = 0;
    for (const el of elements) {
      if (el.hasAttribute(ATTR)) continue;
      const prev = el.style.getPropertyValue("display");
      if (prev) el.setAttribute(PREV, prev);
      el.style.setProperty("display", "none", "important");
      el.setAttribute(ATTR, kind);
      n++;
    }
    return n;
  }

  /** Restore every element hidden with this kind. */
  function unhideAll(root, kind) {
    for (const el of root.querySelectorAll(`[${ATTR}="${kind}"]`)) restore(el);
  }

  function restore(el) {
    {
      const prev = el.getAttribute(PREV);
      el.style.removeProperty("display");
      if (prev) el.style.setProperty("display", prev);
      el.removeAttribute(PREV);
      el.removeAttribute(ATTR);
    }
  }

  /** Make `elements` the exact set hidden with this kind: show the rest again. Returns newly hidden count. */
  function syncAll(root, elements, kind) {
    const keep = new Set(elements);
    for (const el of root.querySelectorAll(`[${ATTR}="${kind}"]`)) {
      if (!keep.has(el)) restore(el);
    }
    return hideAll(elements, kind);
  }

  /** Call onScan now, then at most once per intervalMs while nodes are added or removed
   *  (or, if `attributes` is given, while those attributes change). */
  function watch(root, onScan, { intervalMs = 150, attributes = null } = {}) {
    const doc = root.ownerDocument || root;
    const Observer = doc.defaultView.MutationObserver;
    let timer = null;
    let stopped = false;
    const observer = new Observer(() => {
      if (timer || stopped) return;
      timer = setTimeout(() => {
        timer = null;
        if (!stopped) onScan();
      }, intervalMs);
    });
    onScan();
    observer.observe(root, attributes ? { childList: true, subtree: true, attributeFilter: attributes } : { childList: true, subtree: true });
    return () => {
      stopped = true;
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }

  return { ATTR, hideAll, unhideAll, syncAll, watch };
})();
