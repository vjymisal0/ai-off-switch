// URL rules for Google Search. The same logic is mirrored by the static
// declarativeNetRequest rulesets in rules/; this copy handles in-page navigation.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.urlRules = (() => {
  const AI_MODE = "50";
  const WEB = "14";

  function parse(href) {
    try {
      return new URL(href);
    } catch {
      return null;
    }
  }

  function isSearch(url) {
    if (!url || url.protocol !== "https:" || url.pathname !== "/search") return false;
    const host = url.hostname;
    return host.startsWith("www.") && AIOFF.GOOGLE_DOMAINS.includes(host.slice(4));
  }

  function isGoogleSearchUrl(href) {
    return isSearch(parse(href));
  }

  /** udm=50 (AI Mode) → normal web results (udm=14), or the homepage when there is no query. */
  function aiModeRedirect(href) {
    const url = parse(href);
    if (!isSearch(url) || url.searchParams.get("udm") !== AI_MODE) return null;
    if (!(url.searchParams.get("q") || "").trim()) return `${url.origin}/`;
    url.searchParams.set("udm", WEB);
    return url.toString();
  }

  /** Plain searches (no udm, no tbm) → the "Web" results tab (udm=14). */
  function webOnlyRedirect(href) {
    const url = parse(href);
    if (!isSearch(url)) return null;
    const p = url.searchParams;
    if (p.has("udm") || p.has("tbm") || !(p.get("q") || "").trim()) return null;
    p.append("udm", WEB);
    return url.toString();
  }

  return { isGoogleSearchUrl, aiModeRedirect, webOnlyRedirect };
})();
