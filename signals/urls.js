/**
 * Pull hosts out of pasted text. Never fetches them.
 */

const BREAKS = new Set([" ", "\t", "\n", "\r", "<", ">", '"', "'", "(", ")", "[", "]", ",", ";", "{", "}"]);

/**
 * @param {string} text
 * @returns {string[]}
 */
function tokens(text) {
  const out = [];
  let cur = "";
  for (const ch of text) {
    if (BREAKS.has(ch)) {
      if (cur) out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * @param {string} token
 * @returns {string}
 */
function hostFromToken(token) {
  let value = token.trim();
  while (value.endsWith(".") || value.endsWith(":") || value.endsWith("!") || value.endsWith("?")) {
    value = value.slice(0, -1);
  }
  const lower = value.toLowerCase();
  if (lower.startsWith("https://")) value = value.slice(8);
  else if (lower.startsWith("http://")) value = value.slice(7);
  const at = value.lastIndexOf("@");
  if (at >= 0) value = value.slice(at + 1);
  const slash = value.indexOf("/");
  if (slash >= 0) value = value.slice(0, slash);
  const query = value.indexOf("?");
  if (query >= 0) value = value.slice(0, query);
  const hash = value.indexOf("#");
  if (hash >= 0) value = value.slice(0, hash);
  const colon = value.indexOf(":");
  if (colon >= 0) value = value.slice(0, colon);
  if (value.startsWith("[")) return "";
  if (value.endsWith(".")) value = value.slice(0, -1);
  if (!value.includes(".")) return "";
  if (value.includes("..")) return "";
  if (value.length > 253) return "";
  for (const label of value.split(".")) {
    if (label.length === 0 || label.length > 63) return "";
  }
  return value;
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function extractHosts(text) {
  if (typeof text !== "string") return [];
  const seen = new Set();
  const hosts = [];
  for (const token of tokens(text)) {
    const host = hostFromToken(token);
    if (!host) continue;
    const key = host.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    hosts.push(host);
  }
  return hosts;
}
