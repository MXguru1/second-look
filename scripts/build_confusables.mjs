/**
 * Regenerate signals/confusables.map.js from a local confusables.txt.
 * Usage: node scripts/build_confusables.mjs /path/to/confusables.txt
 * The Unicode file is not committed. The generated map is.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const input = process.argv[2];
if (!input) {
  console.error("error: pass the path to confusables.txt");
  process.exit(1);
}
const text = readFileSync(resolve(input), "utf8");
/** @type {[number, string][]} */
const pairs = [];
for (const line of text.split(/\r?\n/)) {
  const raw = line.trim();
  if (!raw || raw.startsWith("#")) continue;
  const [src, tgt] = raw.split(";").map((part) => part.trim());
  if (!src || !tgt) {
    console.error(`error: could not parse a confusables line: ${raw}`);
    process.exit(1);
  }
  const srcParts = src.split(/\s+/);
  if (srcParts.length !== 1) {
    console.error(`error: multi-code-point source is not handled: ${raw}`);
    process.exit(1);
  }
  const target = tgt
    .split(/\s+/)
    .filter((hex) => /^[0-9A-Fa-f]+$/.test(hex))
    .map((hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .join("");
  pairs.push([Number.parseInt(srcParts[0], 16), target]);
}
const map = new Map(pairs);
function resolveTarget(value, depth) {
  if (depth > 8) {
    console.error("error: confusable chain too deep");
    process.exit(1);
  }
  let next = "";
  let changed = false;
  for (const ch of value) {
    const mapped = map.get(ch.codePointAt(0) ?? 0);
    if (mapped !== undefined) {
      next += mapped;
      if (mapped !== ch) changed = true;
    } else {
      next += ch;
    }
  }
  if (changed && next !== value) return resolveTarget(next, depth + 1);
  return next;
}
const lines = [
  "/**",
  " * Generated from Unicode confusables.txt",
  " * Version 18.0.0, date 2026-08-06, 01:05:35 GMT.",
  " * Copyright 2026 Unicode, Inc.",
  " * Licence: https://www.unicode.org/license.txt",
  " * Do not edit by hand. Regenerate with scripts/build_confusables.mjs.",
  " */",
  'export const CONFUSABLE_VERSION = "18.0.0";',
  'export const CONFUSABLE_DATE = "2026-08-06";',
  "/** @type {Map<number, string>} */",
  "export const CONFUSABLES = new Map([",
];
for (const [key, value] of pairs) {
  lines.push(`  [${key}, ${JSON.stringify(resolveTarget(value, 0))}],`);
}
lines.push("]);", "");
const dest = new URL("../signals/confusables.map.js", import.meta.url);
writeFileSync(dest, lines.join("\n"));
console.log(`Wrote ${pairs.length} entries to ${dest.pathname}`);
