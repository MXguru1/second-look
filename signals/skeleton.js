/**
 * Unicode UTS #39 skeleton. One published algorithm, not a private score.
 * https://www.unicode.org/reports/tr39
 */

import { CONFUSABLES, CONFUSABLE_VERSION } from "./confusables.map.js";

export { CONFUSABLE_VERSION };

/**
 * @param {string} value
 * @returns {string}
 */
export function skeleton(value) {
  if (typeof value !== "string") throw new Error("skeleton expected a string");
  let current = value.normalize("NFKD");
  for (let pass = 0; pass < 4; pass += 1) {
    let next = "";
    let changed = false;
    for (const ch of current) {
      const cp = ch.codePointAt(0) ?? 0;
      const mapped = CONFUSABLES.get(cp);
      if (mapped !== undefined) {
        next += mapped;
        if (mapped !== ch) changed = true;
      } else {
        next += ch;
      }
    }
    next = next.normalize("NFKD");
    if (!changed || next === current) return next;
    current = next;
  }
  return current;
}

/**
 * Levenshtein over code points. Strings longer than 256 code points return 257
 * so a huge paste cannot be treated as one edit away from a known domain.
 * @param {string} left
 * @param {string} right
 * @returns {number}
 */
export function levenshtein(left, right) {
  const a = Array.from(left);
  const b = Array.from(right);
  if (a.length > 256 || b.length > 256) return 257;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i += 1) {
    const row = [i + 1];
    for (let j = 0; j < b.length; j += 1) {
      const cost = a[i] === b[j] ? 0 : 1;
      const del = prev[j + 1] + 1;
      const ins = row[j] + 1;
      const sub = prev[j] + cost;
      row.push(del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub);
    }
    prev = row;
  }
  return prev[b.length];
}
