import assert from "node:assert/strict";
import test from "node:test";
import { questions, guidance } from "../sites/second-look/clarification.js";
import { inspectMessage } from "../sites/second-look/recognition-v2.js";
import { suggestions, draft } from "../sites/second-look/circle.js";

const steps = answers => guidance(answers).map(step => step.id);

test("skipping is distinct from no or unsure and does not assert anything", () => {
  assert.deepEqual(steps({}), []);
  assert.deepEqual(steps({ shared: "skip", verified: "skip" }), []);
  assert.deepEqual(steps({ verified: "no" }), ["verify"]);
  assert.deepEqual(steps({ verified: "unsure" }), ["verify"]);
  assert.deepEqual(steps({ shared: "no" }), ["check"]);
  assert.deepEqual(steps({ shared: "private input", arbitrary: "yes" }), []);
});

test("an unflagged message can still lead to immediate recovery help", () => {
  const hits = inspectMessage("Can we chat this afternoon?");
  assert.equal(hits.length, 0);
  const actions = guidance({ shared:"yes", verified:"yes", initiated:"yes" });
  assert.equal(actions[0].id, "recover");
  assert.match(actions[0].action, /bank/);
  assert.match(actions[0].action, /trusted device/);
  assert.equal(steps({ shared:"unsure" })[0], "recover");
  assert.notEqual(guidance({shared:"unsure"})[0].reason,actions[0].reason);
});

test("combined circumstances do not cancel one another or duplicate advice", () => {
  assert.deepEqual(steps({initiated:"no", verified:"no", request:"yes", pressure:"yes", isolation:"yes", shared:"yes"}),
    ["recover","protect","verify","support","time"]);
  assert.deepEqual(steps({initiated:"yes", verified:"yes", request:"yes"}), ["protect"]);
  assert.deepEqual(steps({initiated:"no", verified:"yes"}), ["verify"]);
  assert.deepEqual(steps({initiated:"yes", verified:"yes", request:"no", shared:"no", isolation:"no", pressure:"no"}),["check"]);
});

test("advice does not rewrite the text assessment or Trusted Circle suggestions", () => {
  const hits = inspectMessage("Share your screen");
  const before = draft(suggestions(hits));
  const items = guidance({shared:"yes", isolation:"yes", pressure:"yes"});
  assert.equal(items.length,3);
  assert.deepEqual(inspectMessage("Share your screen"),hits);
  assert.equal(before,draft(suggestions(hits)));
  assert.doesNotMatch(before,/secret|quickly|bank/);
});

test("all 4096 answer sets preserve priority, opt-out and recovery routing", () => {
  assert.equal(questions.length,6);
  const values = ["skip","no","yes","unsure"];
  for (let n=0;n<4096;n++) {
    const answers = Object.freeze(Object.fromEntries(questions.map(({id},i)=>[id,values[(n >> (2*i)) & 3]])));
    const actions = guidance(answers);
    const ids = actions.map(item=>item.id);
    assert.equal(ids.length>0,n!==0);
    assert.equal(new Set(ids).size,ids.length);
    assert.equal(ids[0]==="recover",["yes","unsure"].includes(answers.shared));
    assert.equal(ids.includes("protect"),["yes","unsure"].includes(answers.request));
    assert.equal(ids.includes("support"),["yes","unsure"].includes(answers.isolation));
    assert.equal(ids.includes("time"),["yes","unsure"].includes(answers.pressure));
    assert.equal(ids.includes("verify"),[answers.initiated,answers.verified].some(v=>v==="no"||v==="unsure"));
    for (const step of actions) {
      assert.ok(step.action && step.reason);
      assert.doesNotMatch(step.action, /is safe|is a scam|no risk/i);
    }
  }
});
