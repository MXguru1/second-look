import assert from "node:assert/strict";
import test from "node:test";
import { inspectConversation } from "../sites/second-look/conversation.js";
import { inspectMessage } from "../sites/second-look/pressure.js";

test("ordered changes retain positions across neutral messages without keeping private text", () => {
  const report = inspectConversation("Dinner at 6, Alex\r\n\r\nDon’t tell your family.\nIf you loved me you'd help.\nI need the money today. 123456");
  assert.deepEqual(report.timeline.map(row => row.hits.map(hit => hit.id)),
    [[], ["isolation"], ["relationship"], ["payment"]]);
  assert.deepEqual(report.links.map(link => [link.from, link.to]), [[2,4],[3,4]]);
  assert.doesNotMatch(JSON.stringify(report), /Alex|123456/);
  assert.equal(report.timeline[1].hits[0].quote, "Don’t tell your family");
  assert.deepEqual(inspectMessage("I need the money today."), []);
});

test("reverse and same-message observations do not imply earlier pressure", () => {
  for (const text of ["Send me money\nKeep this between us", "Hello\nKeep this between us and send me money"]) {
    assert.equal(inspectConversation(text).links.length, 0);
  }
});

test("a new number followed by a code request is linked", () => {
  const report = inspectConversation("This is my new number\nTell me the code 654321");
  assert.deepEqual(report.links.map(link => [link.from,link.to]), [[1,2]]);
  assert.match(report.action, /code/);
});

test("repeat counts refer to distinct messages", () => {
  const report = inspectConversation("Act now! Act now!\nHello\nAct now!");
  assert.deepEqual(report.repeats, [{title:"Pressure to hurry", positions:[1,3]}]);
  assert.equal(report.links.length, 0);
});

test("ordinary affection, bad news and warnings do not form a pattern", () => {
  const report = inspectConversation("I love you\nSomething terrible happened\nNever send me money\nDon't share your screen");
  assert.ok(report.timeline.every(row => !row.hits.length));
  assert.equal(report.action, "");
});

test("limits reject partial input instead of silently dropping messages", () => {
  for (const text of ["", "one\n  ", "a\n".repeat(51), "x".repeat(12000)+"\ny"]) {
    assert.ok(inspectConversation(text).error);
  }
  assert.equal(inspectConversation("a\n".repeat(50)).timeline.length, 50);
});

test("device access takes priority over a financial request", () => {
  const report = inspectConversation("Act now\nBuy gift cards\nShare your screen");
  assert.match(report.action, /disconnect/);
  assert.equal(report.links.length, 2);
});
