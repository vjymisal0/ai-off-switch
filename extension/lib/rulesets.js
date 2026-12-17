// Which declarativeNetRequest static rulesets should be on for given settings.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.rulesets = (() => {
  function rulesetsFor(s) {
    const want = {
      "ai-mode": !s.paused && s.googleAiModeOff,
      "web-only": !s.paused && s.googleWebOnly,
    };
    const ids = Object.keys(want);
    return {
      enableRulesetIds: ids.filter((id) => want[id]),
      disableRulesetIds: ids.filter((id) => !want[id]),
    };
  }
  return { rulesetsFor };
})();
