/**
 * The two reads both the page and the bridge call. The floor is always this function.
 * A model reply is not an input.
 */

import { assess } from "./assess.js";

/**
 * The domain typed into the page, when there is a page. The bridge has no page.
 * @returns {string}
 */
export function domainFromPage() {
  if (typeof document === "undefined") return "";
  const field = document.querySelector("#known");
  if (!field || typeof field.value !== "string") return "";
  return field.value;
}

/**
 * Score text using only the domain in the page field.
 * A domain argument from a model is ignored on purpose.
 * @param {string} text
 */
export function assessFromPage(text) {
  const domain = domainFromPage().trim();
  return assess(text, { knownGoodDomains: domain ? [domain] : [] });
}

/**
 * Score text against a domain the caller supplies.
 * The caller must score the same text again with its own domain.
 * @param {string} text
 * @param {string} knownGoodDomain
 */
export function assessFromCaller(text, knownGoodDomain) {
  const domain = typeof knownGoodDomain === "string" ? knownGoodDomain.trim() : "";
  return assess(text, { knownGoodDomains: domain ? [domain] : [] });
}
