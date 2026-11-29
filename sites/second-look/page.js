import { assess } from "./signals/assess.js";
import { highlightSegments } from "./signals/highlight.js";
import { extractHosts } from "./signals/urls.js";

const EXAMPLE_TRUSTED = [
  "Harbour Timber",
  "Tax invoice. The one you usually pay.",
  "Pay at harbourtimber.com.au",
  "BSB 062-000 Account 12345678",
].join("\n");
const EXAMPLE_DOMAIN = "harbourtimber.com.au";
const EXAMPLE_MESSAGE = [
  "From: Accounts <accounts@harb0urtimber.com.au>",
  "Subject: Urgent: bank details have changed",
  "",
  "Please pay invoice #4471 today to our new account.",
  "BSB 000-000 Account 00000000",
  "Do not call the old number, this is confidential.",
].join("\n");

const WHAT_TO_DO = {
  high: "Stop. Do not pay.",
  medium: "Hold on. Do not pay yet.",
  low: "Hold on. Phone them first.",
  none: "Nothing obvious stood out.",
};

const PHONE = "Phone them on a number you already had, from an old bill, a card, or a website you have used before. Do not use a number, a link, or a bank account from this message.";

const form = document.querySelector("#desk");
const trusted = document.querySelector("#trusted");
const known = document.querySelector("#known");
const message = document.querySelector("#message");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const knownFact = document.querySelector("#known-fact");
const knownAccount = document.querySelector("#known-account");
const newFact = document.querySelector("#new-fact");
const newAccount = document.querySelector("#new-account");
const knownContact = document.querySelector("#known-contact");
const newContact = document.querySelector("#new-contact");
const compareNote = document.querySelector("#compare-note");
const floor = document.querySelector("#floor");
const now = document.querySelector("#now");
const signals = document.querySelector("#signals");
const steps = document.querySelector("#steps");
const marked = document.querySelector("#marked");

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function addStep(text, link) {
  const item = document.createElement("li");
  item.appendChild(document.createTextNode(text));
  if (link) {
    item.appendChild(document.createTextNode(" "));
    const anchor = document.createElement("a");
    anchor.href = link.href;
    anchor.textContent = link.label;
    item.appendChild(anchor);
  }
  steps.appendChild(item);
}

function hostsOf(text) {
  if (typeof text !== "string" || text.trim() === "") return [];
  return extractHosts(text);
}

function moneyLines(text) {
  const lines = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.length > 80) continue;
    const lower = trimmed.toLowerCase();
    if (lower.includes("bsb") || lower.includes("account") || lower.includes("iban")) lines.push(trimmed);
    if (lines.length === 2) break;
  }
  return lines;
}

function phones(text) {
  const found = [];
  const compact = text.replace(/[ \t]+/g, " ");
  const patterns = [
    /1[38]00 ?\d{3} ?\d{3}/g,
    /04\d{2} ?\d{3} ?\d{3}/g,
    /\(0\d\) ?\d{4} ?\d{4}/g,
    /0\d \d{4} \d{4}/g,
    /0\d\d{8}/g,
    /13 ?\d{2} ?\d{2}/g,
  ];
  for (const pattern of patterns) {
    for (const match of compact.matchAll(pattern)) addPhone(found, match[0]);
  }
  return found.slice(0, 3);
}

function addPhone(found, value) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 6) return;
  for (let i = found.length - 1; i >= 0; i -= 1) {
    const other = found[i].replace(/\D/g, "");
    if (other.includes(digits)) return;
    if (digits.includes(other)) found.splice(i, 1);
  }
  found.push(value.trim());
}

function bpayCodes(text) {
  const codes = [];
  for (const line of text.split("\n")) {
    const lower = line.toLowerCase();
    if (!lower.includes("bpay") && !lower.includes("biller code")) continue;
    const match = line.match(/\d{3,10}/);
    if (match && !codes.includes(match[0])) codes.push(match[0]);
    if (codes.length === 2) break;
  }
  return codes;
}

function nameChar(ch) {
  if (/[0-9]/.test(ch)) return `the number ${ch}`;
  if (/[a-z]/.test(ch)) return `the letter ${ch}`;
  if (/[A-Z]/.test(ch)) return `the capital ${ch}`;
  return `the character ${ch}`;
}

function changedSpan(left, right) {
  const a = Array.from(left);
  const b = Array.from(right);
  let start = 0;
  while (start < a.length && start < b.length && a[start].toLowerCase() === b[start].toLowerCase()) start += 1;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA].toLowerCase() === b[endB].toLowerCase()) {
    endA -= 1;
    endB -= 1;
  }
  return {
    left: a.slice(start, endA + 1).join(""),
    right: b.slice(start, endB + 1).join(""),
  };
}

function writeDiff(node, value, other, empty) {
  clearNode(node);
  if (!value) {
    node.textContent = empty;
    return;
  }
  if (!other || value.toLowerCase() === other.toLowerCase()) {
    node.textContent = value;
    return;
  }
  const mine = Array.from(value);
  const theirs = Array.from(other);
  let start = 0;
  while (start < mine.length && start < theirs.length && mine[start].toLowerCase() === theirs[start].toLowerCase()) start += 1;
  let end = mine.length - 1;
  let endTheirs = theirs.length - 1;
  while (end >= start && endTheirs >= start && mine[end].toLowerCase() === theirs[endTheirs].toLowerCase()) {
    end -= 1;
    endTheirs -= 1;
  }
  node.appendChild(document.createTextNode(mine.slice(0, start).join("")));
  const mark = document.createElement("mark");
  mark.textContent = mine.slice(start, end + 1).join("") || value;
  node.appendChild(mark);
  node.appendChild(document.createTextNode(mine.slice(end + 1).join("")));
}

function spellChange(left, right) {
  const span = changedSpan(left, right);
  if (Array.from(span.left).length === 1 && Array.from(span.right).length === 1) {
    return `Your old bill has ${nameChar(span.left)}. The new message has ${nameChar(span.right)}.`;
  }
  if (span.left && span.right && span.left.length <= 12 && span.right.length <= 12) {
    return `Your old bill has "${span.left}". The new message has "${span.right}".`;
  }
  return "";
}

function contactLines(text) {
  return [...phones(text).map((item) => `Phone ${item}`), ...bpayCodes(text).map((item) => `BPAY ${item}`)];
}

let lastShare = "";

function showComparison(trustedText, suspectText, trustedHosts, suspectHosts) {
  const left = trustedHosts[0] || "";
  const right = suspectHosts[0] || "";
  const hostsDiffer = left !== "" && right !== "" && left.toLowerCase() !== right.toLowerCase();
  writeDiff(knownFact, left, right, "No website in this one.");
  writeDiff(newFact, right, left, "No website in this one.");
  knownFact.className = "fact";
  newFact.className = hostsDiffer ? "fact diff" : "fact";
  const trustedMoney = moneyLines(trustedText);
  const suspectMoney = moneyLines(suspectText);
  const moneyDiffer = trustedMoney.length > 0 && suspectMoney.length > 0
    && trustedMoney.join("\n") !== suspectMoney.join("\n");
  knownAccount.textContent = trustedMoney.length === 0 ? "No bank details in this one." : trustedMoney.join("\n");
  if (trustedMoney.length === 1 && suspectMoney.length === 1 && moneyDiffer) {
    clearNode(newAccount);
    writeDiff(newAccount, suspectMoney[0], trustedMoney[0], "");
  } else {
    newAccount.textContent = suspectMoney.length === 0 ? "No bank details in this one." : suspectMoney.join("\n");
  }
  knownAccount.className = "account";
  newAccount.className = moneyDiffer ? "account diff" : "account";
  const trustedContact = contactLines(trustedText);
  const suspectContact = contactLines(suspectText);
  knownContact.textContent = trustedContact.join("\n");
  newContact.textContent = suspectContact.join("\n");
  const contactDiffer = trustedContact.length > 0 && suspectContact.length > 0
    && trustedContact.join("\n") !== suspectContact.join("\n");
  knownContact.hidden = trustedContact.length === 0;
  newContact.hidden = suspectContact.length === 0;
  newContact.className = contactDiffer ? "account diff" : "account";
  const notes = [];
  if (trustedText.trim() === "") notes.push("The left side is empty. Paste an old bill there, then look again.");
  else if (hostsDiffer) notes.push("The website is not the same.");
  else if (left !== "" && right !== "") notes.push("The website matches. Read the rest before you pay.");
  if (hostsDiffer) {
    const spelled = spellChange(left, right);
    if (spelled) notes.push(spelled);
  }
  if (moneyDiffer) {
    notes.push("The bank details are not the same.");
    if (trustedMoney.length === 1 && suspectMoney.length === 1) {
      const spelled = spellChange(trustedMoney[0], suspectMoney[0]);
      if (spelled) notes.push(spelled);
    }
  }
  if (contactDiffer) notes.push("The phone number or BPAY code is not the same.");
  if (notes.length === 0) notes.push("Look at the two sides. If something you usually pay is missing, do not pay.");
  compareNote.textContent = notes.join(" ");
  const bits = ["Second Look looked at two messages on this device."];
  if (left) bits.push(`The old bill shows ${left}.`);
  if (right) bits.push(`The new message shows ${right}.`);
  if (hostsDiffer && spellChange(left, right)) bits.push(spellChange(left, right));
  else if (hostsDiffer) bits.push("The websites are not the same.");
  if (moneyDiffer) bits.push("The bank details are not the same.");
  if (contactDiffer) bits.push("The phone number or BPAY code is not the same.");
  bits.push("Do not pay until you have phoned them on a number you already had.");
  bits.push("This is a second opinion, not a guarantee.");
  lastShare = bits.join(" ");
}

function rememberTrusted() {
  const hosts = hostsOf(trusted.value);
  known.value = hosts[0] || "";
  return hosts;
}

function show(verdict, source, trustedText, trustedHosts) {
  if (!verdict.ok) {
    result.hidden = true;
    status.textContent = verdict.reason;
    return;
  }
  status.textContent = "Checked on this device. Neither message was sent anywhere.";
  result.hidden = false;
  showComparison(trustedText, source, trustedHosts, hostsOf(source));
  floor.textContent = WHAT_TO_DO[verdict.floor] ?? verdict.floor;
  floor.className = `floor ${verdict.floor}`;
  const bankChange = verdict.signals.some((signal) => signal.id === "phrase-bank-change");
  now.textContent = verdict.floor === "none" && !bankChange
    ? "If it asks for money, still phone them on a number you already had. This is not the same as safe to pay."
    : PHONE;
  clearNode(signals);
  if (verdict.signals.length === 0) {
    const item = document.createElement("li");
    item.textContent = "Nothing on our list showed up in this message.";
    signals.appendChild(item);
  }
  for (const signal of verdict.signals) {
    const item = document.createElement("li");
    item.textContent = signal.detail;
    signals.appendChild(item);
  }
  clearNode(steps);
  addStep(PHONE);
  if (verdict.floor === "high" || verdict.floor === "medium" || bankChange) {
    addStep("Do not pay, and do not change any bank details you have saved, until that phone call checks out.");
  }
  if (verdict.floor === "high" || bankChange) {
    addStep("If you already sent the money, call your bank now and ask them to stop the payment.", {
      href: "https://www.scamwatch.gov.au/stop-check-protect/what-to-do-if-youve-been-scammed",
      label: "What to do if money has already moved",
    });
    addStep("You can also make a report to the police online.", {
      href: "https://www.cyber.gov.au/report-and-recover/report",
      label: "Make a police report",
    });
  }
  if (verdict.floor === "high" || verdict.floor === "medium" || bankChange) {
    addStep("Then report the message.", {
      href: "https://www.scamwatch.gov.au/report-a-scam",
      label: "Report it to Scamwatch",
    });
    addStep("If you are worried about your identity, phone IDCARE on 1800 595 160.", {
      href: "tel:1800595160",
      label: "Call 1800 595 160",
    });
  }
  if (verdict.floor === "none") {
    addStep("Nothing on our list showed up. That is not the same as safe to pay. This is a second opinion, not a guarantee.");
  } else {
    addStep("This is a second opinion, not a guarantee.");
  }
  addStep("If someone is in immediate danger, call 000.", { href: "tel:000", label: "Call 000" });
  clearNode(marked);
  const needles = verdict.signals.map((signal) => signal.evidence);
  for (const segment of highlightSegments(source, needles)) {
    if (!segment.text) continue;
    if (segment.hit) {
      const mark = document.createElement("mark");
      mark.textContent = segment.text;
      marked.appendChild(mark);
    } else {
      marked.appendChild(document.createTextNode(segment.text));
    }
  }
  result.scrollIntoView({ block: "start" });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const trustedHosts = rememberTrusted();
    show(assess(message.value, { knownGoodDomains: trustedHosts }), message.value, trusted.value, trustedHosts);
  } catch (err) {
    result.hidden = true;
    const detail = err instanceof Error ? err.message : "unknown error";
    status.textContent = "We could not finish the check. Nothing was sent. Try the message again, or ask someone you trust to read it with you.";
    console.error("assess failed", detail);
  }
});

document.querySelector("#example").addEventListener("click", () => {
  trusted.value = EXAMPLE_TRUSTED;
  known.value = EXAMPLE_DOMAIN;
  message.value = EXAMPLE_MESSAGE;
  status.textContent = "This example is made up. Press Look at these two.";
  result.hidden = true;
  message.focus();
});

document.querySelector("#share").addEventListener("click", async () => {
  if (!lastShare) return;
  try {
    await navigator.clipboard.writeText(lastShare);
    status.textContent = "Copied. You can paste it into a message to family, or show it at the bank. It does not include the account numbers.";
  } catch (err) {
    status.textContent = "The copy did not work. The words are on the page. You can read them out.";
    console.error("copy failed", err instanceof Error ? err.message : "unknown error");
  }
});

document.querySelector("#clear").addEventListener("click", () => {
  form.reset();
  result.hidden = true;
  status.textContent = "Cleared. Paste an old bill on the left and the new message on the right.";
  trusted.focus();
});
