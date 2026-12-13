import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import type { KnipConfig } from "knip";

// Legacy code in public/ is loaded via <script src> and importScripts(), which
// Knip can't follow. Treat every script referenced that way as an entry so
// unreferenced files still show up as unused.
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

const SCRIPT_REFS = [/<script[^>]*\bsrc="([^"?#]+)/g, /importScripts\(\s*["']([^"'?#]+)/g];

const legacyEntries = [...walk("public"), ...walk("entrypoints")]
  .filter((f) => /\.(html|js|ts)$/.test(f))
  .flatMap((file) => {
    const text = readFileSync(file, "utf8");
    // importScripts() resolves from the extension root; <script src> from the page.
    return SCRIPT_REFS.flatMap((re, i) =>
      [...text.matchAll(re)].map((m) =>
        posix.normalize(join(i === 0 ? dirname(file) : "public", m[1])),
      ),
    );
  })
  // Skip build outputs (e.g. material-options.js) and dangling references.
  .filter((f) => existsSync(f))
  .map((f) => relative(".", f).split("\\").join("/"));

export default {
  entry: [...new Set(legacyEntries)],
  project: ["**/*.{ts,js,mjs}"],
} satisfies KnipConfig;
