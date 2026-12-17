import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./helpers/load.js";

/** File names in a zip, read from its central directory. */
function zipEntries(file) {
  const buf = readFileSync(file);
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  assert.ok(end >= 0, "not a zip file");
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50, "bad central directory entry");
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    names.push(buf.toString("utf8", p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

function manifestFiles(m) {
  return [
    m.background.service_worker,
    m.action.default_popup,
    m.options_page,
    ...Object.values(m.icons),
    ...Object.values(m.action.default_icon),
    ...m.declarative_net_request.rule_resources.map((r) => r.path),
    ...m.content_scripts.flatMap((c) => c.js),
  ];
}

test("package contains only extension files", { skip: process.platform !== "win32" && "package.ps1 needs Windows PowerShell" }, () => {
  const manifest = readJson("extension/manifest.json");
  execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(ROOT, "scripts", "package.ps1")], {
    cwd: ROOT,
    stdio: "pipe",
  });
  const zip = path.join(ROOT, "dist", `ai-off-switch-${manifest.version}.zip`);
  assert.ok(existsSync(zip), `missing ${zip}`);
  const names = zipEntries(zip);
  assert.ok(names.includes("manifest.json"), "manifest.json at the zip root");
  for (const name of names) {
    assert.ok(!name.includes("\\"), `backslash in zip entry ${name}`);
    assert.ok(!/^(node_modules|tests|scripts|docs|dist|\.git)\//.test(name), `unexpected entry ${name}`);
    assert.ok(!name.split("/").some((part) => part.startsWith("_")), `reserved name (Chrome writes _metadata when loading unpacked): ${name}`);
  }
  for (const f of manifestFiles(manifest)) assert.ok(names.includes(f), `zip is missing ${f}`);
});

test("every file the manifest names exists", () => {
  const manifest = readJson("extension/manifest.json");
  for (const f of manifestFiles(manifest)) assert.ok(existsSync(path.join(ROOT, "extension", f)), `missing extension/${f}`);
});
