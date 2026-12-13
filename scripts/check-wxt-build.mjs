import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(".output/chrome-mv3");
const mustExist = [
  "background.js",
  "background_v3.js",
  "background-main.js",
  "options.html",
  "material-options.js",
  "activesessionview.html",
  "manifest.json",
  "theme/tokens.css",
  "theme/base.css",
  "theme/fonts.css",
  "fonts/roboto-flex-latin-wght.woff2",
  "fonts/material-symbols-rounded.woff2",
];

for (const f of mustExist) {
  assert.ok(fs.existsSync(path.join(out, f)), `missing ${f}`);
}

const manifest = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
assert.equal(manifest.background?.service_worker, "background.js");
assert.equal(manifest.options_page, "options.html");

const sw = fs.readFileSync(path.join(out, "background.js"), "utf8");
assert.match(sw, /importScripts\([`'"]background_v3\.js[`'"]\)/);

const v3 = fs.readFileSync(path.join(out, "background_v3.js"), "utf8");
assert.match(v3, /importScripts\(\s*[`'"]background-main\.js[`'"]\s*\)/);

console.log("wxt build check ok");
