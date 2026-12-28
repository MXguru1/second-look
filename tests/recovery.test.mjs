import assert from "node:assert/strict";
import test from "node:test";
import { plan } from "../sites/second-look/plan.js";

test("all 16 combinations prioritize isolation, then the bank, without duplicate steps", () => {
  const risks = ["paid", "login", "device", "identity"];
  for (let mask = 0; mask < 16; mask++) {
    const selected = risks.filter((_, index) => mask & (1 << index));
    const steps = plan(selected);
    assert.deepEqual(steps, [
      ...(selected.includes("device") ? ["isolate"] : []),
      ...(!mask ? ["verify"] : []),
      ...(mask & 13 ? ["bank"] : []),
      ...(mask & 6 ? ["accounts"] : []),
      ...(mask & 8 ? ["identity"] : []),
      ...(mask & 4 ? ["repair"] : []),
      "report"
    ]);
  }
});
