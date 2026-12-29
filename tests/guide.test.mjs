import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nextSteps } from "../sites/second-look/guide.js";

const home = readFileSync(new URL("../sites/second-look/index.html", import.meta.url), "utf8");

test("ten starting points are present even without script execution", () => {
  for (const id of ["live", "threat", "device", "payment", "support", "refund", "unsure"]) {
    assert.match(home, new RegExp('<details id="' + id + '">'));
  }
  for (const href of ["./message.html", "./message.html?view=conversation", "./recovery.html"]) {
    assert.ok(home.includes('href="' + href + '"'));
  }
  assert.match(home, /href="tel:000"/);
  assert.match(home, /href="#desk"/);
});

test("guided answers preserve urgent actions, regardless of input order", () => {
  const order = ["danger", "device", "live", "paid", "threat", "shared"];
  for (let mask = 1; mask < 64; mask++) {
    const answers = order.filter((_, i) => mask & (1 << i));
    const steps = nextSteps([...answers].reverse());
    assert.deepEqual(steps, answers);
    for (const step of steps) {
      assert.ok(home.includes('data-step="' + step + '"'));
      assert.ok(home.includes('value="' + step + '"'));
    }
  }
});

test("uncertainty keeps the independent verification option", () => {
  assert.deepEqual(nextSteps([]), ["verify"]);
  assert.deepEqual(nextSteps(["unknown"]), ["verify"]);
  assert.deepEqual(nextSteps(["paid", "paid"]), ["paid"]);
});

test("the first visit presents three choices and immediate help before any tools", () => {
  const [start, tools] = home.split('<details id="more-help">');
  assert.ok(tools, "more help must start collapsed");
  const choices = start.match(/<nav class="start-choices"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(choices);
  assert.deepEqual([...choices.matchAll(/href="\.\/([\w-]+)\.html"/g)].map(item => item[1]),
    ["now", "remember", "guided"]);
  assert.match(start, /href="tel:000"/);
  assert.match(start, /Call your bank now[\s\S]*href="\.\/recovery\.html"/);
  assert.match(start, /href="\.\/on-my-own\.html"/);
  assert.doesNotMatch(start, /<(form|textarea|input|details)\b/);
  assert.match(tools, /<details id="bill-tools">[\s\S]*<form id="desk"/);
  assert.match(tools, /href="\.\/incident\.html"/);
  assert.match(tools, /href="\.\/message\.html#circle"/);
});

test("a message can lead to an answer without copying, uploading or using a script", () => {
  const read = name => readFileSync(new URL("../sites/second-look/"+name+".html", import.meta.url), "utf8");
  const tap = read("remember");
  assert.doesNotMatch(tap, /<(form|script|input|textarea|iframe|button)\b|https?:\/\/|download/i);
  assert.match(tap, /connect-src 'none'/);
  assert.match(tap, /href="tel:000"[\s\S]*Call your bank now[\s\S]*<details/);
  assert.match(tap, /No typing/);
  assert.match(tap, /href="\.\/message\.html"/);
  assert.match(tap, /href="\.\/recovery\.html"/);
  assert.match(tap, /href="\.\/on-my-own\.html/);
  for (const id of ["money", "code", "access", "threat", "other"]) {
    const answer = tap.split('id="' + id + '"')[1]?.split("</details>")[0];
    assert.ok(answer);
    assert.match(answer, /<summary>[\s\S]*Change[\s\S]*<p><strong>/);
  }
  assert.match(home, /No typing[\s\S]*href="\.\/remember\.html">I got a message/);
  assert.match(read("message").split("<form")[0], /href="\.\/remember\.html"/);
  assert.match(read("incident").split('id="file-actions"')[0], /paper[\s\S]*passwords/i);
});
