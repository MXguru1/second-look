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
