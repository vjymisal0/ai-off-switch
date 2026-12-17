import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { EXT, readJson } from "./helpers/load.js";

const manifest = readJson("extension/manifest.json");

test("manifest is version 3", () => {
  assert.equal(manifest.manifest_version, 3);
});

test("permissions are exactly storage, declarativeNetRequest and activeTab", () => {
  assert.deepEqual([...manifest.permissions].sort(), ["activeTab", "declarativeNetRequest", "storage"]);
});

test("host_permissions are only google search domains and www.youtube.com", () => {
  const hosts = manifest.host_permissions;
  assert.ok(hosts.includes("https://www.youtube.com/*"), "youtube host must be present from v1.0");
  assert.ok(hosts.includes("https://www.google.com/*"));
  assert.ok(hosts.includes("https://www.google.co.in/*"));
  for (const h of hosts) {
    assert.ok(
      /^https:\/\/www\.google\.[a-z.]+\/\*$/.test(h) || h === "https://www.youtube.com/*",
      `unexpected host permission: ${h}`
    );
  }
  const all = JSON.stringify(manifest);
  assert.ok(!all.includes("<all_urls>"));
  assert.ok(!all.includes("m.youtube.com"));
});

test("content script matches stay inside host permissions", () => {
  const hosts = new Set(manifest.host_permissions);
  for (const cs of manifest.content_scripts) {
    for (const m of cs.matches) assert.ok(hosts.has(m), `match outside host permissions: ${m}`);
  }
});

function referencedFiles(m) {
  const files = [m.background.service_worker, m.action.default_popup, m.options_page];
  for (const cs of m.content_scripts) files.push(...cs.js, ...(cs.css || []));
  for (const r of m.declarative_net_request.rule_resources) files.push(r.path);
  if (m.icons) files.push(...Object.values(m.icons));
  if (m.action.default_icon) files.push(...Object.values(m.action.default_icon));
  return files;
}

test("every file referenced by the manifest exists", () => {
  for (const f of referencedFiles(manifest)) {
    assert.ok(existsSync(path.join(EXT, f)), `missing ${f}`);
  }
});

test("no remote URLs in manifest outside host permissions", () => {
  const { host_permissions, content_scripts, ...rest } = manifest;
  assert.ok(!/https?:\/\//.test(JSON.stringify(rest)), "remote URL found in manifest");
});

test("welcome page exists, is opened on install, and loads only local scripts", () => {
  const html = readFileSync(path.join(EXT, "welcome/welcome.html"), "utf8");
  assert.match(html, /<script src="welcome\.js"><\/script>/);
  for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
    assert.ok(existsSync(path.join(EXT, "welcome", src)), `missing ${src}`);
  }
  assert.match(readFileSync(path.join(EXT, "background.js"), "utf8"), /welcome\/welcome\.html/);
});
