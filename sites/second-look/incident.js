export const kinds = {
  event: "Contact or event", evidence: "Evidence reference", attempt: "Attempted, no money sent",
  paid: "Payment sent", returned: "Money recovered", done: "Recovery action completed", next: "Follow-up needed"
};
export const financial = ["attempt", "paid", "returned"];

export function cents(value) {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0")) || null;
}

export function ordered(rows) {
  return [...rows].sort((a, b) => a.date.localeCompare(b.date));
}

export function totals(rows) {
  const sum = kind => rows.filter(row => row.kind === kind).reduce((total, row) => total + row.amount, 0);
  const paid = sum("paid");
  const returned = sum("returned");
  return { paid, attempt: sum("attempt"), returned, outstanding: paid >= returned ? paid - returned : null };
}

const currency = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

export function money(amount) {
  return currency.format(amount / 100);
}

export function balance(rows) {
  const { attempt, paid, returned, outstanding } = totals(rows);
  return [
    "Attempted only " + money(attempt), "Sent " + money(paid), "Recovered " + money(returned),
    outstanding === null ? "Cannot calculate outstanding loss. Check the included payments and recoveries."
      : "Outstanding " + money(outstanding)
  ].join("\n");
}

export function describe(row) {
  const amount = financial.includes(row.kind) ? " · " + money(row.amount) : "";
  return row.date + " · " + kinds[row.kind] + amount + "\n" + row.note;
}

const purpose = {
  bank: "Bank assistance request\nPlease review the transactions below and advise whether any funds can be recalled.",
  police: "Incident account for police\nThese are my recollections and references. Original evidence is held separately.",
  support: "Request for support\nPlease help me review what happened and decide what to do next."
};

export function report(rows, audience) {
  const selected = ordered(rows.filter(row => row.include === true));
  if (!selected.length) return "";
  return [
    purpose[audience],
    "Selected entries only · Dates in YYYY-MM-DD order",
    ...selected.map(describe),
    ...(selected.some(row => financial.includes(row.kind)) ? ["AUD totals for these entries only\n" + balance(selected)] : [])
  ].join("\n\n");
}
