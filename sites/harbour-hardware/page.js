import { EMAIL, gateBankChange, partnerRequest, publicSupplier } from "./shop-data.js";

const record = document.querySelector("#record");
const email = document.querySelector("#email");
const outbound = document.querySelector("#outbound");
const verdict = document.querySelector("#verdict");

function row(label, value) {
  const term = document.createElement("dt");
  term.textContent = label;
  const detail = document.createElement("dd");
  detail.textContent = value;
  record.append(term, detail);
}

const supplier = publicSupplier();
row("Supplier", supplier.name);
row("Known-good domain", supplier.knownGoodDomain);
row("BSB", supplier.bsb);
row("Account", supplier.account);
row("Account name", supplier.accountName);
email.textContent = EMAIL;
outbound.textContent = partnerRequest();

document.querySelector("#score").addEventListener("click", () => {
  try {
    const decision = gateBankChange(EMAIL);
    const word = decision.floor === "high" ? "High risk" : decision.floor || "Not scored";
    verdict.className = decision.floor || "";
    verdict.textContent = decision.ok
      ? `${word}. The page did not refuse a change.`
      : `${word}. ${decision.reason}`;
  } catch (err) {
    const detail = err instanceof Error ? err.message : "unknown error";
    verdict.textContent = `The check failed closed: ${detail}`;
    console.error("shop score failed", detail);
  }
});
