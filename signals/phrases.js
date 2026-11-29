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
      detail: "They are asking you to pay a different bank account.",
    });
  }
  const urgency = firstHit(lower, URGENCY);
  if (urgency) {
    hits.push({
      id: "phrase-urgency",
      level: "medium",
      evidence: urgency,
      detail: "They are trying to rush you so you do not stop to check.",
    });
  }
  const authority = firstHit(lower, AUTHORITY);
  if (authority) {
    hits.push({
      id: "phrase-authority",
      level: "medium",
      evidence: authority,
      detail: "They are using a job title, or a story about a boss, to make you act.",
    });
  }
  const gift = firstHit(lower, GIFT);
  if (gift) {
    hits.push({
      id: "phrase-gift-card",
      level: "high",
      evidence: gift,
      detail: "They are asking you to pay with a gift card.",
    });
  }
  const secrecy = firstHit(lower, SECRECY);
  if (secrecy) {
    hits.push({
      id: "phrase-secrecy",
      level: "medium",
      evidence: secrecy,
      detail: "They are telling you not to phone the usual number, or not to tell anyone.",
    });
  }
  return hits;
}
