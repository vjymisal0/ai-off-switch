// The only external addresses the extension knows. They are opened in a new tab
// only when the user clicks them; the extension never requests them itself.
// An empty string means "not known yet": the matching link is hidden.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.links = {
  REPO_URL: "",
  NEW_ISSUE_URL: "",
  STORE_SUPPORT_URL: "",
  PRIVACY_URL: "",
  SIGNUP_URL: "",
};
