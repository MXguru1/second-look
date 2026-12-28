import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, sep } from "node:path";
import test from "node:test";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function filesUnder(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...filesUnder(path));
    else if (name.endsWith(".js") || name.endsWith(".mjs")) out.push(path);
  }
  return out;
}

test("our code does not fetch, and does not swallow errors", () => {
  const roots = [join(ROOT, "signals"), join(ROOT, "sites")];
  const banned = ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon("];
  for (const root of roots) {
    for (const path of filesUnder(root)) {
      if (path.split(sep).includes("runtime") || path.endsWith("confusables.map.js")) continue;
      const text = readFileSync(path, "utf8");
      for (const token of banned) {
        assert.equal(text.includes(token), false, `${path} contains ${token}`);
      }
      assert.equal(/catch\s*{[\s\n\r]*}/.test(text), false, `${path} has an empty catch`);
      assert.equal(text.includes("TODO"), false, `${path} has a TODO`);
    }
  }
});

test("our code does not read browser storage or cookies, and does not log to the console", () => {
  const banned = ["localStorage", "sessionStorage", "document.cookie", "console.log("];
  for (const root of [join(ROOT, "signals"), join(ROOT, "sites")]) {
    for (const path of filesUnder(root)) {
      if (path.split(sep).includes("runtime") || path.endsWith("confusables.map.js")) continue;
      const text = readFileSync(path, "utf8");
      for (const token of banned) {
        assert.equal(text.includes(token), false, `${path} contains ${token}`);
      }
    }
  }
});
