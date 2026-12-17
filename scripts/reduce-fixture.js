// Dev-time helper, never shipped. Paste this expression into a live Google or
// YouTube page (DevTools console or a browser tool's JS runner) and call it:
//   reduceFixture({ keep: [["[role=heading]", 20], ["a h3", 3], ["a[href*='udm=']", 20]] })
// It returns a small skeleton of the page: only the elements matched by `keep`
// (each selector capped at its count), their whole subtree, and their ancestors.
// Attributes kept: id, role, aria-*, href (path + q/udm/tbm/v/hl only), title,
// hidden, is-shorts, lang, dir, type. Text is cut to 120 characters. Account
// areas and anything that looks like an email address are removed.
(function reduceFixture({ keep = [] } = {}) {
  const KEEP_ATTRS = new Set(["id", "role", "href", "title", "hidden", "is-shorts", "lang", "dir", "type"]);
  const MARK = "data-fixture-keep";
  const marked = [];
  const mark = (el) => { if (!el.hasAttribute(MARK)) { el.setAttribute(MARK, ""); marked.push(el); } };
  for (const [sel, max] of keep) {
    for (const el of [...document.querySelectorAll(sel)].slice(0, max)) {
      mark(el);
      el.querySelectorAll("*").forEach(mark);
      for (let p = el.parentElement; p; p = p.parentElement) mark(p);
    }
  }
  const root = document.documentElement.cloneNode(true);
  marked.forEach((el) => el.removeAttribute(MARK));

  root.querySelectorAll(`body *:not([${MARK}])`).forEach((el) => el.remove());
  root.querySelectorAll("head > *:not(title)").forEach((el) => el.remove());
  root.querySelectorAll("script, style, link, noscript, iframe, template, meta, object, embed, video, audio, canvas, img").forEach((el) => el.remove());
  root.querySelectorAll("#gb, [aria-label*='Google Account' i], #avatar-btn, ytd-topbar-menu-button-renderer").forEach((el) => el.remove());
  root.querySelectorAll("svg").forEach((el) => el.replaceChildren()); // no innerHTML: YouTube enforces Trusted Types

  const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT);
  const comments = [];
  for (let n = walker.currentNode; n; n = walker.nextNode()) {
    if (n.nodeType === Node.COMMENT_NODE) { comments.push(n); continue; }
    if (n.nodeType === Node.TEXT_NODE) {
      let v = n.nodeValue.replace(EMAIL, "user@example.com").replace(/\s+/g, " ");
      if (v.length > 120) v = v.slice(0, 120) + "…";
      n.nodeValue = v;
      continue;
    }
    for (const attr of [...n.attributes]) {
      const name = attr.name;
      if (!(KEEP_ATTRS.has(name) || name.startsWith("aria-"))) { n.removeAttribute(name); continue; }
      if (name === "href") {
        try {
          const u = new URL(attr.value, location.href);
          const q = new URLSearchParams();
          for (const k of ["q", "udm", "tbm", "v", "hl"]) if (u.searchParams.has(k)) q.set(k, u.searchParams.get(k));
          const qs = q.toString();
          n.setAttribute("href", (u.origin === location.origin ? "" : u.origin) + u.pathname + (qs ? `?${qs}` : ""));
        } catch { n.removeAttribute("href"); }
      } else {
        n.setAttribute(name, attr.value.replace(EMAIL, "user@example.com"));
      }
    }
  }
  comments.forEach((c) => c.remove());
  // Drop wrappers that ended up empty.
  for (let changed = true; changed; ) {
    changed = false;
    root.querySelectorAll("body div:empty, body span:empty").forEach((el) => { el.remove(); changed = true; });
  }
  return "<!doctype html>\n" + root.outerHTML.replace(/>\s+</g, ">\n<");
})
