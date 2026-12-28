import test from "node:test";
import assert from "node:assert/strict";
import { topics, draft, suggestions } from "../sites/second-look/circle.js";
import { inspectConversation } from "../sites/second-look/conversation.js";
import { inspectMessage } from "../sites/second-look/pressure.js";

test("only known labels reach the draft, never raw values, quotes or arbitrary keys", () => {
  const hits = inspectMessage("Alex at alex@example.org says tell me the code 918273");
  const text = draft([...suggestions(hits), "__proto__", "Alex", "918273"], "alex@example.org");
  assert.match(text, /code/);
  assert.doesNotMatch(text, /Alex|918273|@|tell me|__proto__/i);
});
test("conversation matches are grouped once without copying chronology", () => {
  const report = inspectConversation("Keep this between us\nSend me money\nBuy gift cards\nSend me money");
  const ids = suggestions(report.timeline.flatMap(row => row.hits));
  assert.deepEqual(ids.sort(), ["money", "secrecy"]);
  assert.equal(draft(ids).split("•").length, 3);
});
test("a general request works without disclosing any concerns", () => {
  assert.equal(draft([]), draft(["unknown"]));
  assert.doesNotMatch(draft([]), /•/);
  assert.match(draft([]), /second opinion/i);
});
test("selected request and topics can be changed without retaining removed details", () => {
  assert.notEqual(draft([], "call"), draft([], "sit"));
  assert.doesNotMatch(draft(["rush"], "sit"), /payment/i);
  for (const topic of topics) assert.ok(draft([topic.id]).includes(topic.label));
});
