import assert from "node:assert/strict";
import test from "node:test";
import {existsSync,readFileSync} from "node:fs";

const site=new URL("../sites/second-look/",import.meta.url);
const page=name=>readFileSync(new URL(name+".html",site),"utf8");
const link=/href="\.\/on-my-own\.html"[^>]*>I have no one to ask/;
const own=()=>page("on-my-own");

test("direct routes do not require a result or a Trusted Circle draft",()=>{
  for (const path of ["index","now","help","recovery"]) assert.match(page(path),link,path);
  const [checker,circle]=page("message").split('<main id="circle"');
  assert.match(checker.split("<form")[0],link);
  assert.match(checker.slice(checker.indexOf('id="open-circle"')),link);
  assert.match(circle.split("<fieldset>")[0],link);
  assert.match(page("index"),/href="\.\/message.html#circle"/);
  assert.match(page("now"),/id="draft" href="\.\/message.html#circle"/);
});

test("emergency, pausing and immediate recovery do not depend on opening a panel",()=>{
  const first=own().split("<details")[0];
  assert.match(first,/href="tel:000"[\s\S]*<h1>/);
  assert.match(first,/If it.s safe, (?:hang up|stop replying)/i);
  assert.match(first,/another (?:safe|trusted) device/i);
  assert.match(first,/Call your bank now/i);
  assert.match(first,/href="\.\/recovery\.html"/);
  assert.match(first,/href="#services"/);
});

test("no account, script, form, outgoing data or social contact required",()=>{
  const html=own();
  assert.doesNotMatch(html,/<(?:script|iframe|form|textarea|input|object|img|embed|base|video)\b|http-equiv="refresh"|\son\w+=|#circle|mailto:|sms:/i);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/name="referrer" content="no-referrer"/);
  assert.match(html,/Sovereign Hive Security/);
  assert.doesNotMatch(html,/pty\s+ltd/i);
  for (const [,href] of html.matchAll(/href="(\.\/[^"]+)"/g)) {
    assert.ok(existsSync(new URL(href,site)),href);
    assert.ok(!href.includes("?"));
  }
});

test("Australian support services pair verified phone numbers with online options",()=>{
  const html=own();
  const phones=[...html.matchAll(/href="tel:(\d+)"[^>]*>([^<]+)/g)].map(([,number,label])=>{
    assert.ok(label.replaceAll(" ","").includes(number));
    return number;
  });
  assert.deepEqual(phones,["000","1300292371","1800595160","1800007007"]);
  const links=[...html.matchAll(/<a rel="noreferrer" href="(https:[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(links,["https://www.cyber.gov.au/guidance/practical-cyber-security-advice","https://www.idcare.org/get_help/help_main","https://ndh.org.au/"]);
  assert.equal((html.match(/https?:\/\//g) ?? []).length,links.length);
  assert.match(html,/id="services"/);
  assert.match(html,/IDCARE/);
  assert.match(html,/National Debt Helpline/);
});

test("independent checks and private incident notes are optional and distinct",()=>{
  const html=own();
  assert.match(html,/official app/i);
  assert.match(html,/href="\.\/incident\.html"/);
  assert.match(html,/encrypted file/);
  assert.match(html,/browser history/i);
  assert.match(html,/href="\.\/help\.html"/);
  assert.match(html,/href="\.\/now\.html"/);
});
