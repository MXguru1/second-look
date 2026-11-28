/**
 * Split text into plain segments. The page must put these in text nodes,
 * never into HTML.
 * @param {string} text
 * @param {string[]} needles
 * @returns {{ text: string, hit: boolean }[]}
 */
export function highlightSegments(text, needles) {
  if (typeof text !== "string") throw new Error("highlight expected text");
  const ranges = [];
  const lower = text.toLowerCase();
  for (const needle of needles) {
    if (typeof needle !== "string" || needle.length === 0) continue;
    const wanted = needle.toLowerCase();
    let from = 0;
    while (from <= lower.length - wanted.length) {
      const at = lower.indexOf(wanted, from);
      if (at < 0) break;
      ranges.push([at, at + wanted.length]);
      from = at + wanted.length;
    }
  }
  ranges.sort((left, right) => left[0] - right[0] || right[1] - left[1]);
  /** @type {number[][]} */
  const merged = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (!last || range[0] >= last[1]) merged.push([range[0], range[1]]);
    else if (range[1] > last[1]) last[1] = range[1];
  }
  /** @type {{ text: string, hit: boolean }[]} */
  const segments = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), hit: false });
    segments.push({ text: text.slice(start, end), hit: true });
    cursor = end;
  }
  if (cursor < text.length || segments.length === 0) {
    segments.push({ text: text.slice(cursor), hit: false });
  }
  return segments;
}
