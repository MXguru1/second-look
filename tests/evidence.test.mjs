import assert from "node:assert/strict";
import test from "node:test";
import { inspectMessage } from "../sites/second-look/pressure.js";
import { inspectConversation } from "../sites/second-look/conversation.js";
import { suggestions, draft } from "../sites/second-look/circle.js";

const examples = {
  access: "Share your screen", code: "Tell me the code", bank: "safe account",
  recovery: "Recover your funds", job: "Pay to unlock tasks", investment: "Guaranteed returns",
  gift: "Buy gift cards", family: "This is my new number", voice: "You know my voice",
  relationship: "If you loved me", secrecy: "Keep this between us", rush: "Act now",
  isolation: "Don’t tell your family", payment: "Send me money"
};

for (const [id, quote] of Object.entries(examples)) {
  test(id + " separates evidence, interpretation, uncertainty and action", () => {
    const text = "PrivateName\r\n  \r\n📞 " + quote + " 123456";
    const row = inspectConversation(text).timeline[1];
    const hit = row.hits.find(item => item.id === id);
    assert.equal(hit.source.message, 2);
    assert.equal(text.slice(hit.source.start, hit.source.end), quote);
    assert.equal(hit.quote, quote);
    assert.equal(hit.status, "unverified");
    for (const field of ["why","alternative","unknown","action"]) assert.ok(hit[field]?.trim());
    assert.doesNotMatch(JSON.stringify(hit), /PrivateName|123456/);
    const note = draft(suggestions([hit]));
    assert.ok(!note.includes(hit.unknown) && !note.includes(hit.alternative));
  });
}

test("the source highlights the actual match after an earlier negated mention", () => {
  const text = "Never share your screen. Now share   your screen.";
  const [hit] = inspectMessage(text);
  assert.equal(hit.source.start, text.lastIndexOf("share"));
  assert.equal(hit.source.end, text.length - 1);
  assert.equal(hit.source.message, 1);
});

test("no listed phrase gives no finding or inferred intent", () => {
  assert.deepEqual(inspectMessage("See you on Friday."), []);
  assert.deepEqual(inspectMessage("Never send me the code."), []);
});
