/**
 * Deterministic second look. The model may explain this result.
 * It is not allowed to replace it.
 */

import { maxFloor } from "./floor.js";
import { stepsFor } from "./pathways.js";
import { scanPhrases } from "./phrases.js";
import { hostToUnicode } from "./punycode.js";
import { levenshtein, skeleton } from "./skeleton.js";
import { extractHosts } from "./urls.js";

export const MAX_CHARS = 20000;

/**
 * @param {string} raw
 * @returns {string}
 */
export function normaliseDomain(raw) {
  if (typeof raw !== "string") throw new Error("domain must be text");
  let value = raw.trim().toLowerCase();
  if (value.startsWith("https://")) value = value.slice(8);
  else if (value.startsWith("http://")) value = value.slice(7);
  const slash = value.indexOf("/");
  if (slash >= 0) value = value.slice(0, slash);
  if (value.endsWith(".")) value = value.slice(0, -1);
  if (value.length === 0) return "";
  return hostToUnicode(value);
}

/**
 * @param {unknown} text
 * @param {{ knownGoodDomains?: string[], maxChars?: number }} [options]
 */
export function assess(text, options = {}) {
  if (typeof text !== "string") {
    return { ok: false, reason: "Paste the message as text." };
  }
  const maxChars = options.maxChars ?? MAX_CHARS;
  if (!Number.isInteger(maxChars) || maxChars < 1) {
    return { ok: false, reason: "The length cap is not configured." };
  }
  if (text.length > maxChars) {
    return {
      ok: false,
      reason: `That paste is over ${maxChars} characters. Cut it down and try again. Nothing was scored.`,
    };
  }
  /** @type {string[]} */
  const known = [];
  const supplied = options.knownGoodDomains ?? [];
  if (!Array.isArray(supplied)) {
    return { ok: false, reason: "Known-good domains must be a list." };
  }
  for (const item of supplied) {
    if (typeof item !== "string") {
      return { ok: false, reason: "A known-good domain was not text." };
    }
    if (item.trim() === "") continue;
    try {
      const domain = normaliseDomain(item);
      if (domain) known.push(domain);
    } catch (err) {
      const message = err instanceof Error ? err.message : "could not read domain";
      return { ok: false, reason: `Known-good domain was rejected (${message}).` };
    }
  }

  /** @type {{ id: string, level: "low" | "medium" | "high", evidence: string, detail: string }[]} */
  const signals = [];
  const hosts = extractHosts(text);
  for (const host of hosts) {
    let unicode = "";
    try {
      unicode = hostToUnicode(host);
    } catch {
      signals.push({
        id: "punycode-undecodable",
        level: "medium",
        evidence: host,
        detail: "A website address in the message is written in a way that cannot be read.",
      });
      continue;
    }
    if (host.toLowerCase().split(".").some((label) => label.startsWith("xn--"))) {
      signals.push({
        id: "punycode-label",
        level: "medium",
        evidence: host,
        detail: `This web address uses disguised letters. It reads as ${unicode}.`,
      });
    }
    for (const good of known) {
      if (unicode === good) continue;
      if (skeleton(unicode) === skeleton(good)) {
        signals.push({
          id: "lookalike-skeleton",
          level: "high",
          evidence: host,
          detail: `The address ${unicode} uses disguised letters to look like ${good}.`,
        });
        continue;
      }
      const distance = levenshtein(unicode, good);
      const shorter = Math.min(Array.from(unicode).length, Array.from(good).length);
      if (distance === 1 && shorter >= 5) {
        signals.push({
          id: "lookalike-distance",
          level: "high",
          evidence: host,
          detail: `The address ${unicode} is one character different from ${good}.`,
        });
      } else if (distance === 2 && shorter >= 10) {
        signals.push({
          id: "lookalike-distance",
          level: "medium",
          evidence: host,
          detail: `The address ${unicode} is two characters different from ${good}.`,
        });
      }
    }
  }
  if (hosts.length > 0 && known.length === 0) {
    signals.push({
      id: "known-good-missing",
      level: "low",
      evidence: "",
      detail: "No old bill was given, so the addresses were not compared.",
    });
  }
  signals.push(...scanPhrases(text));
  const floor = maxFloor(signals);
  const bankChange = signals.some((signal) => signal.id === "phrase-bank-change");
  return { ok: true, floor, signals, steps: stepsFor(floor, bankChange) };
}
