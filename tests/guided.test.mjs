import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initial, move, current} from "../sites/second-look/guided.js";

const read=name=>readFileSync(new URL("../sites/second-look/"+name,import.meta.url),"utf8");
const follow=(...choices)=>choices.reduce(move,initial);
const choices=["yes","no","unsure","skip"];

test("entry points, emergency and direct routes work without answering",()=>{
  for (const name of ["index.html","on-my-own.html"]) {
    assert.match(read(name),/href="\.\/guided\.html">I don’t know what to do/);
  }
  const html=read("guided.html");
  assert.equal((html.match(/href="tel:000"/g) ?? []).length,1);
  assert.match(html,/href="tel:000"[\s\S]*id="guide"/);
  assert.match(html,/id="fallback"[\s\S]*hang up/i);
  assert.match(html,/Call your bank now/);
  for (const name of ["now.html","recovery.html","on-my-own.html#services"])
    assert.ok(html.includes('href="./'+name+'"'));
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/<(?:form|input|textarea|iframe)\b|https?:\/\/|#circle/i);
});

test("danger stops the guide, uncertainty offers immediate help before continuing",()=>{
  const urgent=follow("yes");
  assert.equal(current(urgent).id,"emergency");
  for (const command of [...choices,"continue","finish"]) assert.deepEqual(move(urgent,command),urgent);
  assert.equal(current(follow("unsure")).id,"danger-check");
  assert.equal(current(follow("unsure","continue")).id,"live");
  assert.deepEqual(move(urgent,"back"),initial);
});

test("live contact and possible monitoring interrupt the questions immediately",()=>{
  for (const choice of ["yes","unsure"]) {
    const call=follow("no",choice);
    assert.equal(current(call).id,"pause");
    assert.deepEqual(move(call,"yes"),call);
    assert.equal(current(move(call,"continue")).id,"device");
    const screen=follow("skip","skip",choice);
    assert.equal(current(screen).id,"safer");
    assert.equal(current(move(screen,"finish")).id,"device-help");
    assert.equal(current(move(screen,"continue")).id,"shared");
  }
});

test("stop now is optional and back or reset clears abandoned decisions",()=>{
  const first=follow("finish");
  assert.equal(current(first).id,"general");
  assert.deepEqual(move(first,"back"),initial);
  const earlier=follow("no","yes","continue");
  assert.deepEqual(move(move(earlier,"finish"),"back"),earlier);
  const edited=move(earlier,"back");
  assert.equal(current(edited).id,"live");
  assert.equal(current(move(move(edited,"no"),"finish")).id,"general");
  assert.deepEqual(move(earlier,"reset"),initial);
  assert.deepEqual(move(initial,"back"),initial);
  assert.deepEqual(move(initial,"invalid"),initial);
});

test("every reachable route keeps danger, device and recovery ahead of general advice",()=>{
  let complete=0,stopped=0;
  function walk(state) {
    const view=current(state);
    assert.deepEqual(move(state,"reset"),initial);
    if (view.type==="question") {
      for (const answer of choices) walk(move(state,answer));
    } else if (view.type==="pause") {
      walk(move(state,"continue"));
    } else if (view.id==="emergency") {
      stopped++;
    } else {
      const [,live,device,shared]=state.answers;
      const possible=s=>["yes","unsure"].includes(s);
      const wanted=possible(device)?"device-help":possible(shared)?"recover":possible(live)?"call-help":"general";
      assert.equal(view.id,wanted);
      assert.equal(view.type,"result");
      assert.ok(view.text.length);
      assert.doesNotMatch(view.text,/you(?:'re| are) safe|no risk/i);
      assert.equal(current(move(state,"back")).id,"shared");
      complete++;
    }
  }
  walk(initial);
  assert.deepEqual([complete,stopped],[192,1]);
});
