// Builds the prefilled GitHub issue link for "Something broke?".
// The page address goes in only when the user ticked the box (the caller decides).
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.report = (() => {
  function issueUrl(base, { version, browser, pageUrl = "" }) {
    const url = new URL(base);
    const body = [
      "**What happened?**",
      "",
      "",
      "**What did you expect?**",
      "",
      "",
      "---",
      `Extension version: ${version}`,
      `Browser: ${browser}`,
    ];
    if (pageUrl) body.push(`Page: ${pageUrl}`);
    url.searchParams.set("title", "Something broke");
    url.searchParams.set("body", body.join("\n"));
    return url.href;
  }

  return { issueUrl };
})();
