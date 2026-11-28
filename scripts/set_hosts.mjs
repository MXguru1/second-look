// Point both sites at their public origins. Run it once the two host names exist.
//
// Usage, from the repo root:
//   node scripts/set_hosts.mjs --desk https://<desk host> --shop https://<shop host>
//   node scripts/set_hosts.mjs --desk https://<desk host> --shop https://<shop host> --write
//   python3 launcher.py build
//
// Without --write it only lists what would change. It never invents a host name and it
// never uploads. The two origins must have different host names: one host with two
// paths is one origin, and then no consent card is shown.
//
// It rewrites the partner address in the shop's HOCON, manifest, data, bridge and page,
// and the partner origins in both _headers files. The local model address stays. The
// generated network file is not touched here: launcher.py build writes it from the HOCON.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LOOPBACK = ["127.0.0.1", "localhost", "[::1]"];

/** The files that name a partner origin. The interop fixtures keep their loopback names. */
const FILES = [
  "sites/harbour-hardware/harbour_accounts.hocon",
  "sites/harbour-hardware/agent-manifest.json",
  "sites/harbour-hardware/shop-data.js",
  "sites/harbour-hardware/bridge/bridge-actions.js",
  "sites/harbour-hardware/index.html",
  "sites/harbour-hardware/_headers",
  "sites/second-look/_headers",
];

/** Sentences written for the local demo. A script cannot reword them. */
const BY_HAND = [
  ["sites/harbour-hardware/index.html", "Open this shop as"],
  ["sites/second-look/index.html", "opened as localhost port"],
];

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

/**
 * @param {string[]} argv
 * @param {string} name
 * @param {string | null} fallback
 */
function option(argv, name, fallback) {
  const at = argv.indexOf(name);
  if (at < 0) return fallback;
  if (argv[at + 1] === undefined) fail(`${name} needs a value.`);
  return argv[at + 1];
}

/**
 * Check one origin and return it without a trailing slash.
 * @param {string} label
 * @param {string | null} value
 */
function origin(label, value) {
  if (!value) fail(`Give ${label} an origin, such as https://name.example.`);
  let url;
  try {
    url = new URL(value);
  } catch (err) {
    fail(`${label} is not a URL (${err instanceof Error ? err.message : "bad value"}).`);
  }
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    fail(`${label} must be an origin only: scheme and host, no path.`);
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && LOOPBACK.includes(url.hostname))) {
    fail(`${label} must use https. Only a loopback address may use http.`);
  }
  return url.origin;
}

/**
 * The other loopback spelling of an origin, or null. The local files list both.
 * @param {string} value
 */
function twin(value) {
  const url = new URL(value);
  if (url.hostname === "127.0.0.1") return `${url.protocol}//localhost:${url.port}`;
  if (url.hostname === "localhost") return `${url.protocol}//127.0.0.1:${url.port}`;
  return null;
}

/**
 * Replace each old origin, then drop a repeat that the replacement left in a list.
 * @param {string} text
 * @param {[string, string][]} swaps
 */
function rewrite(text, swaps) {
  let out = text;
  for (const [from, to] of swaps) out = out.split(from).join(to);
  for (const [, to] of swaps) {
    out = out.split(`${to} ${to}`).join(to);
    out = out.split(`"${to}", "${to}"`).join(`"${to}"`);
  }
  return out;
}

const argv = process.argv.slice(2);
const write = argv.includes("--write");
const desk = origin("--desk", option(argv, "--desk", null));
const shop = origin("--shop", option(argv, "--shop", null));
const fromDesk = origin("--from-desk", option(argv, "--from-desk", "http://127.0.0.1:8080"));
const fromShop = origin("--from-shop", option(argv, "--from-shop", "http://localhost:8081"));
if (new URL(desk).hostname === new URL(shop).hostname) {
  fail("The desk and the shop need different host names. One host with two paths is one origin.");
}

/** @type {[string, string][]} */
const swaps = [];
for (const [from, to] of [[fromDesk, desk], [fromShop, shop]]) {
  swaps.push([from, to]);
  const other = twin(from);
  if (other) swaps.push([other, to]);
}

let changed = 0;
for (const file of FILES) {
  const full = path.join(ROOT, file);
  const before = readFileSync(full, "utf8");
  const after = rewrite(before, swaps);
  if (after === before) {
    console.log(`same     ${file}`);
    continue;
  }
  changed += 1;
  const oldLines = before.split("\n");
  const newLines = after.split("\n");
  console.log(`${write ? "wrote   " : "would   "} ${file}`);
  for (let i = 0; i < newLines.length; i += 1) {
    if (oldLines[i] !== newLines[i]) console.log(`           line ${i + 1}`);
  }
  if (write) writeFileSync(full, after);
}

for (const [file, words] of BY_HAND) {
  const lines = readFileSync(path.join(ROOT, file), "utf8").split("\n");
  const at = lines.findIndex((line) => line.includes(words));
  if (at >= 0) console.log(`by hand   ${file} line ${at + 1}: this sentence is about the local demo. Reword it.`);
}

if (!write) {
  console.log(`Nothing was written. ${changed} file(s) would change. Add --write to change them.`);
} else {
  console.log(`${changed} file(s) changed. Now run: python3 launcher.py build`);
  console.log("That rebuilds harbour_accounts.network.json from the HOCON and runs the tests.");
}
