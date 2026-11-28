/**
 * Readable phrase rules. A hit is a substring, not a score invented by a model.
 * Matching is one lowercased pass with includes, so a pasted message cannot
 * force a nested-regex blow-up.
 */

/** @typedef {{ id: string, level: "low" | "medium" | "high", evidence: string, detail: string }} PhraseHit */

const PAYMENT_WORDS = ["bank", "bsb", "iban", "account number", "account details", "sort code", "swift"];
const CHANGE_WORDS = [
  "have changed",
  "has changed",
  "now changed",
  "new bank",
  "new account",
  "updated bank",
  "updated account",
  "please update your records",
  "payment details",
];

const URGENCY = [
  "urgent",
  "immediately",
  "right away",
  "within 24 hours",
  "asap",
  "final notice",
  "overdue",
  "act now",
];

const AUTHORITY = [
  "managing director",
  "this is the ceo",
  "do not discuss",
  "as discussed on the phone",
  "accounts payable",
];

const GIFT = ["gift card", "google play card", "itunes", "steam wallet"];

const SECRECY = ["do not call", "don't call", "do not tell", "keep this between us", "this is confidential"];

/**
 * @param {string} lower
 * @param {string[]} words
 * @returns {string}
 */
function firstHit(lower, words) {
  for (const word of words) {
    if (lower.includes(word)) return word;
  }
  return "";
}

/**
 * @param {string} text
 * @returns {PhraseHit[]}
 */
export function scanPhrases(text) {
  const lower = text.toLowerCase();
  /** @type {PhraseHit[]} */
  const hits = [];
  const payment = firstHit(lower, PAYMENT_WORDS);
  const change = firstHit(lower, CHANGE_WORDS);
  if (payment && change) {
    hits.push({
      id: "phrase-bank-change",
      level: "high",
      evidence: change,
      detail: `Payment words ("${payment}") sit next to change language ("${change}").`,
    });
  }
  const urgency = firstHit(lower, URGENCY);
  if (urgency) {
    hits.push({
      id: "phrase-urgency",
      level: "medium",
      evidence: urgency,
      detail: `Urgency language: "${urgency}".`,
    });
  }
  const authority = firstHit(lower, AUTHORITY);
  if (authority) {
    hits.push({
      id: "phrase-authority",
      level: "medium",
      evidence: authority,
      detail: `Authority language: "${authority}".`,
    });
  }
  const gift = firstHit(lower, GIFT);
  if (gift) {
    hits.push({
      id: "phrase-gift-card",
      level: "high",
      evidence: gift,
      detail: `Gift-card language: "${gift}".`,
    });
  }
  const secrecy = firstHit(lower, SECRECY);
  if (secrecy) {
    hits.push({
      id: "phrase-secrecy",
      level: "medium",
      evidence: secrecy,
      detail: `Secrecy language: "${secrecy}".`,
    });
  }
  return hits;
}
