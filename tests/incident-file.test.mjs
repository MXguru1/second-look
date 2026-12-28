import assert from "node:assert/strict";
import test from "node:test";
import { seal, restore, validateRows, MAX_BYTES } from "../sites/second-look/incident-file.js";
import { kinds, financial } from "../sites/second-look/incident.js";

const phrase = "local example phrase 🦋 only";
const rows = Object.keys(kinds).map(kind => ({
  date: "2024-02-29", kind, amount: financial.includes(kind) ? 1234 : null,
  note: "Private note 🦋\nline two", id: Symbol(), include: true
}));

test("all entry types survive a round trip without approval or selection state", async () => {
  const file = await seal(rows, phrase);
  assert.equal(Buffer.from(file).includes(Buffer.from("Private note")), false);
  assert.deepEqual(await restore(file, phrase), rows.map(({date,kind,amount,note})=>({date,kind,amount,note})));
  assert.notDeepEqual(await seal(rows, phrase), file);
});
test("wrong passphrase, changed contents, truncated and unsupported files fail", async () => {
  const file = await seal(rows, phrase);
  await assert.rejects(restore(file, phrase+"x"));
  await assert.rejects(restore(file.slice(0,-1), phrase));
  const changed = file.slice();
  changed[changed.length-1] ^= 1;
  await assert.rejects(restore(changed, phrase));
  await assert.rejects(restore(new Uint8Array(99), phrase));
  await assert.rejects(restore(new Uint8Array(MAX_BYTES+1), phrase));
});
test("empty or malformed entries are rejected as a whole", () => {
  const [first] = validateRows(rows);
  for (const bad of [{date:"2026-02-29"},{note:" "},{note:"x".repeat(501)},
    {kind:"__proto__"},{amount:1},{kind:"paid",amount:0},{kind:"paid",amount:0.1}]) {
    assert.throws(()=>validateRows([first,{...first,...bad}]));
  }
  for (const bad of [[],null,Array(1001).fill(first)]) assert.throws(()=>validateRows(bad));
});
test("short or blank passphrases cannot create a file", async () => {
  for (const bad of ["tiny"," ".repeat(20)]) await assert.rejects(seal(rows,bad));
});
