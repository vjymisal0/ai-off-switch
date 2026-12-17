// The only external addresses the extension knows. They are opened in a new tab
// only when the user clicks them; the extension never requests them itself.
// An empty string means "not known yet": the matching link is hidden.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.links = {
  REPO_URL: "https://github.com/vjymisal0/ai-off-switch",
  NEW_ISSUE_URL: "https://github.com/vjymisal0/ai-off-switch/issues/new",
  STORE_SUPPORT_URL: "",
  PRIVACY_URL: "https://github.com/vjymisal0/ai-off-switch/blob/main/PRIVACY.md",
  SIGNUP_URL: "",
  // Official Google pages behind the welcome page's Chrome checklist (checked 2026-12-17).
  HELP_GEMINI_URL: "https://support.google.com/chrome/answer/16283624?hl=en&co=GENIE.Platform%3DDesktop",
  POLICY_AI_MODE_URL: "https://chromeenterprise.google/policies/ai-mode-settings/",
};
