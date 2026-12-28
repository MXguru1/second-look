import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const site = new URL("../sites/second-look/", import.meta.url);
const page = name => readFileSync(new URL(name, site), "utf8");
const home = page("index.html");

test("the immediate route follows emergency help and preserves the direct recovery route", () => {
  assert.match(home, /href="tel:000"[\s\S]*?id="active-help" href="\.\/now\.html"[\s\S]*?class="recover" href="\.\/recovery\.html"/);
  assert.equal(home.match(/id="active-help"/g)?.length, 1);
  assert.equal(home.match(/id="now"/g)?.length, 1);
  assert.ok(home.includes('<details id="live">'));
});

test("immediate actions and exit words are readable before any disclosure", () => {
  const html = page("now.html");
  const first = html.split("<details")[0];
  assert.match(first, /href="tel:000"[\s\S]+id="end-call"[\s\S]+id="hold"/);
  assert.match(first, /if it.s safe, hang up/i);
  assert.match(first, /id="say".*check this myself/i);
  assert.match(first, /id="safer".*trusted device/i);
  assert.match(first, /id="paid".*bank now/i);
  assert.match(first, /id="support-words".*help me/i);
});

test("the immediate page needs no scripts, data entry or third-party services", () => {
  const html = page("now.html");
  assert.doesNotMatch(html, /<(script|form|input|textarea|iframe|object|embed|base)\b|\son\w+=|http-equiv="refresh"/i);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /name="referrer" content="no-referrer"/);
  for (const [, href] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (href === "tel:000") continue;
    assert.match(href, /^\.\/[\w.-]*(?:#circle)?$/);
    assert.ok(existsSync(new URL(href, site)), href);
  }
});

test("the standalone page hands off directly to recovery and a blank Trusted Circle", () => {
  const html = page("now.html");
  assert.match(html, /id="recover" href="\.\/recovery\.html"/);
  assert.match(html, /id="draft" href="\.\/message\.html#circle"/);
  assert.match(html, /nothing is sent/i);
  assert.match(html, /id="device"[\s\S]*?if it.s safe[\s\S]*?disconnect/i);
  assert.match(html, /id="money"[\s\S]*?transfer/i);
  assert.match(html, /Sovereign Hive Security/);
});
