/**
 * Read a saved email file on this device.
 * It never fetches anything, and it never runs the HTML.
 */

import { MAX_CHARS } from "./assess.js";

export const MAX_EML_BYTES = 2 * 1024 * 1024;

/**
 * @param {string} rawHeaders
 * @returns {Record<string, string>}
 */
function parseHeaders(rawHeaders) {
  const unfolded = rawHeaders.replace(/\r?\n[ \t]+/g, " ");
  /** @type {Record<string, string>} */
  const map = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (!(key in map)) map[key] = value;
  }
  return map;
}

/**
 * @param {string} text
 * @returns {string}
 */
function decodeQuotedPrintable(text) {
  const joined = text.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < joined.length; i += 1) {
    const pair = joined.slice(i + 1, i + 3);
    if (joined[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(pair)) {
      bytes.push(Number.parseInt(pair, 16));
      i += 2;
    } else {
      bytes.push(joined.charCodeAt(i) & 0xff);
    }
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
}

/**
 * @param {string} text
 * @returns {string}
 */
function decodeBase64Utf8(text) {
  const clean = text.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

/**
 * @param {string} body
 * @param {string | undefined} encoding
 * @returns {string}
 */
function decodeBody(body, encoding) {
  const enc = (encoding || "").toLowerCase();
  if (enc.includes("quoted-printable")) return decodeQuotedPrintable(body);
  if (enc.includes("base64")) {
    try {
      return decodeBase64Utf8(body);
    } catch (err) {
      const detail = err instanceof Error ? err.message : "invalid";
      return `[Could not decode this part: ${detail}]`;
    }
  }
  return body;
}

/**
 * Turn an HTML part into text. Tags are removed. Nothing is loaded.
 * @param {string} html
 * @returns {string}
 */
function stripHtmlTags(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&/gi, "&")
    .replace(/</gi, "<")
    .replace(/>/gi, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * @param {string} raw
 * @param {number} [depth]
 * @returns {string}
 */
function extractTextBody(raw, depth = 0) {
  if (depth > 4) return "";
  const split = raw.match(/\r?\n\r?\n/);
  if (!split || split.index === undefined) return raw.trim();
  const headers = parseHeaders(raw.slice(0, split.index));
  const body = raw.slice(split.index + split[0].length);
  const type = (headers["content-type"] || "text/plain").toLowerCase();
  const boundary = (headers["content-type"] || "").match(/boundary="?([^";\s]+)"?/i);

  if (type.startsWith("multipart/") && boundary) {
    const parts = body.split(`--${boundary[1]}`).slice(1);
    let htmlFallback = "";
    for (const part of parts) {
      if (part.startsWith("--")) break;
      const trimmed = part.replace(/^\r?\n/, "");
      const partSplit = trimmed.match(/\r?\n\r?\n/);
      if (!partSplit || partSplit.index === undefined) continue;
      const partHeaders = parseHeaders(trimmed.slice(0, partSplit.index));
      const partType = (partHeaders["content-type"] || "text/plain").toLowerCase();
      const disposition = (partHeaders["content-disposition"] || "").toLowerCase();
      if (disposition.includes("attachment")) continue;
      const partBody = trimmed.slice(partSplit.index + partSplit[0].length);
      if (partType.startsWith("multipart/")) {
        const nested = extractTextBody(trimmed, depth + 1);
        if (nested) return nested;
      } else if (partType.startsWith("text/plain")) {
        return decodeBody(partBody, partHeaders["content-transfer-encoding"]).trim();
      } else if (partType.startsWith("text/html") && !htmlFallback) {
        htmlFallback = stripHtmlTags(decodeBody(partBody, partHeaders["content-transfer-encoding"]));
      }
    }
    return htmlFallback;
  }

  const decoded = decodeBody(body, headers["content-transfer-encoding"]);
  return type.startsWith("text/html") ? stripHtmlTags(decoded) : decoded.trim();
}

/**
 * Turn a raw email file into the text the desk compares.
 * @param {string} raw
 * @returns {{ ok: true, text: string, truncated: boolean } | { ok: false, reason: string }}
 */
export function parseEml(raw) {
  if (typeof raw !== "string" || raw.trim() === "") {
    return { ok: false, reason: "That file looks empty." };
  }
  if (raw.length > MAX_EML_BYTES) {
    return { ok: false, reason: "That email file is too large. Copy just the message instead." };
  }
  const split = raw.match(/\r?\n\r?\n/);
  const headers = split && split.index !== undefined ? parseHeaders(raw.slice(0, split.index)) : {};
  const lines = [];
  if (headers.from) lines.push(`From: ${headers.from}`);
  if (headers["reply-to"] && headers["reply-to"] !== headers.from) {
    lines.push(`Reply-To: ${headers["reply-to"]}`);
  }
  if (headers.subject) lines.push(`Subject: ${headers.subject}`);
  const body = extractTextBody(raw);
  if (body) {
    if (lines.length > 0) lines.push("");
    lines.push(body);
  }
  const combined = lines.join("\n").trim();
  if (!combined) return { ok: false, reason: "Could not find readable text in that email file." };
  const truncated = combined.length > MAX_CHARS;
  return { ok: true, text: truncated ? combined.slice(0, MAX_CHARS) : combined, truncated };
}
