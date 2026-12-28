import assert from "node:assert/strict";
import test from "node:test";
import { inspectMessage, inspectConversation, safetyContext } from "../sites/second-look/recognition-v2.js";

const ids = text => inspectMessage(text).map(hit => hit.id);
test("immediate hazards take precedence, financial requests stay visible", () => {
  assert.ok(safetyContext("Fire alarm! Evacuate immediately."));
  assert.deepEqual(ids("Fire alarm! Evacuate immediately."), []);
  assert.ok(ids("Fire alarm! Evacuate immediately. Tell me the code.").includes("code"));
  assert.ok(!safetyContext("Your payment is due immediately."));
  assert.ok(ids("Urgent: transfer the money now").includes("rush"));
});
test("educational language and variable spacing are local to a matching phrase", () => {
  assert.deepEqual(ids("Do   not   share your screen."), []);
  assert.deepEqual(ids("The poster warns against requests to buy gift cards."), []);
  assert.deepEqual(ids("Our guide says never share your code."), []);
  const text = "Never share your code. Now share your code with me.";
  assert.equal(inspectMessage(text)[0].source.start,text.lastIndexOf("share"));
  assert.ok(ids("The workshop warns against gift cards. Please send me the code.").includes("code"));
  assert.ok(ids("They said ‘buy gift cards’ to pay my fine.").includes("gift"));
});
test("personal contexts do not cancel concurrent requests", () => {
  assert.deepEqual(ids("Please keep this between us until her birthday surprise."), []);
  assert.ok(ids("Birthday surprise! Keep this between us and send money.").includes("secrecy"));
  assert.deepEqual(ids("Please share your screen for the team presentation."), []);
  assert.ok(ids("For the presentation share your screen during banking.").includes("access"));
});
test("financial coercion needs relevant context and preserves source positions", () => {
  assert.deepEqual(ids("A real partner would remember my birthday."), []);
  const text = "Hi!\r\n\r\n📱 A real partner would cover the rent without asking.";
  const hit = inspectConversation(text).timeline[1].hits.find(hit=>hit.id==="relationship");
  assert.equal(hit.source.message,2);
  assert.equal(text.slice(hit.source.start,hit.source.end), hit.quote);
  assert.ok(ids("They'll leave me unless I pay").includes("relationship"));
});
test("financial descriptions are never returned as surrounding private text", () => {
  const hits = inspectMessage("PrivateName 491837 They want an upfront fee to release my savings.");
  assert.ok(hits.length);
  assert.doesNotMatch(JSON.stringify(hits), /PrivateName|491837/);
});
test("a later warning cannot erase a previous request", () => {
  const result = inspectConversation("Please tell me the code\nNever share your code");
  assert.equal(result.timeline[0].hits[0].id,"code");
  assert.equal(result.timeline[1].hits.length,0);
});
test("paraphrased obligations, wages and affection receive contextual checks", () => {
  assert.ok(ids("A true friend would lend me the money.").includes("relationship"));
  assert.ok(ids("Pay a deposit to begin work.").includes("job"));
  assert.ok(ids("Give me the digits from your sign-in message.").includes("code"));
  assert.deepEqual(ids("A true friend would come along."), []);
  assert.ok(!ids("A deposit to reserve a campsite.").includes("job"));
  assert.deepEqual(ids("A letter about the release of the new film."), []);
});
test("information about warnings cannot suppress instructions in a new sentence", () => {
  assert.ok(ids("Beware of impostors! Share your screen now.").includes("access"));
  assert.ok(ids("Our workshop explains scams. Buy gift cards now.").includes("gift"));
  assert.ok(ids("A scammer may ask for money, but give me the code.").includes("code"));
});
test("spacing does not remove emergency guidance or shift financial evidence", () => {
  const text = "Smoke   alarm! Leave immediately. Tell me the code.";
  assert.ok(safetyContext(text));
  const hit = inspectMessage(text).find(hit=>hit.id==="code");
  assert.equal(hit.source.start,text.indexOf("Tell"));
  assert.deepEqual(inspectMessage("Smoke   alarm! Leave immediately."),[]);
});
