import assert from "node:assert/strict";
import test from "node:test";
import { cents, totals, report, ordered } from "../sites/second-look/incident.js";

const items = [
  {date:"2026-09-03", kind:"paid", amount:10010, note:"Receipt A", include:true},
  {date:"2026-09-01", kind:"attempt", amount:20000, note:"Blocked", include:true},
  {date:"2026-09-02", kind:"paid", amount:90000, note:"PRIVATE", include:false},
  {date:"2026-09-03", kind:"returned", amount:3010, note:"Refund", include:true}
];

test("money accepts only positive decimal AUD amounts", () => {
  assert.equal(cents("0.01"),1);
  assert.equal(cents("101.1"),10110);
  for (const value of ["", "-1", "0", "1.001", "1e2", "12,000", "99999999999", "NaN"]) {
    assert.equal(cents(value),null);
  }
});
test("chronological view preserves ties and original order", () => {
  assert.deepEqual(ordered(items).map(row=>row.note),["Blocked","PRIVATE","Receipt A","Refund"]);
  assert.equal(items[0].note,"Receipt A");
});
test("unpaid attempts are separate and do not increase outstanding loss", () => {
  assert.deepEqual(totals(items), {paid:100010,attempt:20000,returned:3010,outstanding:97000});
});
test("export recalculates every figure from included entries only", () => {
  const text=report(items,"bank");
  assert.doesNotMatch(text,/PRIVATE|970\.00/);
  assert.match(text,/70\.00/);
  assert.ok(text.indexOf("Blocked") < text.indexOf("Receipt A"));
  assert.equal(report([items[2]],"bank"),"");
});
test("partial reports do not imply a negative loss or complete recovery", () => {
  assert.match(report([items[3]],"police"),/cannot calculate/i);
});
test("audience changes wording and never imports excluded evidence", () => {
  const rows=[{date:"2026-09-04", kind:"evidence", note:"secret", include:false},items[0]];
  const drafts=["police","bank","support"].map(audience=>report(rows,audience));
  assert.equal(new Set(drafts).size,3);
  for(const text of drafts) assert.doesNotMatch(text,/secret/);
});
