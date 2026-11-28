/**
 * Australian next steps. Official pages checked 27 Nov 2026.
 * Scamwatch "what to do": https://www.scamwatch.gov.au/stop-check-protect/what-to-do-if-youve-been-scammed
 * Scamwatch report: https://www.scamwatch.gov.au/report-a-scam
 * IDCARE number is the one Scamwatch publishes (1800 595 160). https://www.idcare.org/
 * The police-report link is not hardcoded: copy it from the live Scamwatch page
 * before deploy. Until then the step points at Scamwatch, which tells people
 * how to make that report.
 */

/**
 * @param {"none" | "low" | "medium" | "high"} floor
 * @param {boolean} bankChange
 * @returns {string[]}
 */
export function stepsFor(floor, bankChange) {
  const steps = [
    "This is a second opinion, not a guarantee.",
    "If the message asks for money or new bank details, phone the organisation on a number you already had before this message.",
  ];
  if (floor === "high" || bankChange) {
    steps.push("Do not pay, and do not change saved bank details, until that call checks out.");
    steps.push(
      "If money has already moved, contact your bank or card provider now and ask them to stop the payment. Scamwatch: https://www.scamwatch.gov.au/stop-check-protect/what-to-do-if-youve-been-scammed",
    );
  }
  if (floor === "high" || floor === "medium" || bankChange) {
    steps.push("Report the approach to Scamwatch: https://www.scamwatch.gov.au/report-a-scam");
    steps.push("For identity support, IDCARE is on 1800 595 160 (https://www.idcare.org/).");
  }
  if (floor === "none") {
    steps.push("No listed signal fired. That is not the same as safe to pay.");
  }
  steps.push("If someone is in immediate danger, call 000.");
  return steps;
}
