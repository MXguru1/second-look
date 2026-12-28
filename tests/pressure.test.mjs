import assert from "node:assert/strict";
import test from "node:test";
import { inspectMessage } from "../sites/second-look/pressure.js";

const fixtures = [
  ["bank", "Transfer your savings to a safe account"],
  ["code", "Read me the verification code"],
  ["access", "Please share your screen"],
  ["family", "Hi Mum, this is my new number"],
  ["relationship", "If you loved me you would send money"],
  ["investment", "Guaranteed returns every week"],
  ["job", "Pay to unlock tasks"],
  ["recovery", "We can recover your funds for an upfront fee"],
  ["secrecy", "Keep this between us"],
  ["rush", "Act now!"],
  ["gift", "Buy gift cards"],
  ["voice", "It’s me, I can’t talk. Send money"]
];
for (const [id, text] of fixtures) {
  test(id + " gives an excerpt, reason and next step", () => {
    const hit = inspectMessage(text).find(item => item.id === id);
    assert.ok(hit && text.includes(hit.quote));
    assert.ok(hit.why && hit.action);
  });
}

test("combined requests put immediate harm first and deduplicate", () => {
  const hits = inspectMessage("ACT NOW! act now! Don’t tell anyone. Share   your SCREEN.");
  assert.deepEqual(hits.map(item => item.id), ["access", "secrecy", "rush"]);
  assert.equal(hits[0].quote, "Share   your SCREEN");
});
test("ordinary reminders and safety notices", () => {
  for (const text of ["Never share your code.", "Your code is 123456. Do not share it.", "Contact now closed.", "Hi Mum, see you at dinner", "Do not share your screen.", ""]) {
    assert.deepEqual(inspectMessage(text), []);
  }
});
test("no surrounding private text returned", () => {
  const result = inspectMessage("Read me the verification code 345678 <img>");
  assert.doesNotMatch(JSON.stringify(result), /345678|<img>/);
});
