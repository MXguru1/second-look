import { assess, MAX_CHARS } from "./signals/assess.js";
import { parseEml } from "./signals/eml.js";
import { highlightSegments } from "./signals/highlight.js";
import { extractHosts } from "./signals/urls.js";

const EXAMPLE_TRUSTED = [
  "Harbour Timber",
  "Tax invoice. The one you usually pay.",
  "Pay at harbourtimber.com.au",
  "BSB 062-000 Account 12345678",
].join("\n");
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

const knownAsk = document.querySelector("#known-ask");
let referenceTouched = false;

function showReference() {
  const hosts = hostsOf(trusted.value);
  if (!referenceTouched) known.value = hosts[0] || "";
  if (trusted.dataset.cut === "1") {
    knownAsk.textContent = "Only part of the old bill is in the box. The website above may be missing. Clear the box and copy a shorter bill that shows their website.";
    return;
  }
  if (!known.value.trim()) {
    knownAsk.textContent = referenceTouched
      ? "That line is empty, so no website will be compared. Type the business website if you know it."
      : "No website in the old bill yet. The check can still run. It will not compare a website.";
    return;
  }
  if (hosts.length > 1 && !referenceTouched) {
    knownAsk.textContent = "This old bill has more than one website. The line above is the one we will use. Change it if that is the wrong business.";
    return;
  }
  knownAsk.textContent = "Is this the business you have been paying? If it is not, change the line above.";
}

function confirmedHosts() {
  const value = known.value.trim();
  return value ? [value] : [];
}

function cutReason() {
  if (message.dataset.cut === "1") {
    return "Only part of the new message is in the box. It was too long, so nothing was scored. Clear the box and copy a shorter part: who sent it, and the lines that ask you to pay.";
  }
  if (trusted.dataset.cut === "1") {
    return "Only part of the old bill is in the box. Nothing was scored, because the website we compare with may be missing. Clear that box and copy a shorter bill.";
  }
  return "";
}

function placeIn(box, raw, forceCut) {
  const text = String(raw || "").replace(/^\uFEFF/, "");
  const cut = forceCut || text.length > MAX_CHARS;
  box.value = cut ? text.slice(0, MAX_CHARS) : text;
  if (cut) box.dataset.cut = "1";
  else delete box.dataset.cut;
  if (box === trusted) {
    referenceTouched = false;
    showReference();
  }
  return cut ? "cut" : (text.trim() ? "ok" : "empty");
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
  const blocked = cutReason();
  if (blocked) {
    result.hidden = true;
    status.textContent = blocked;
    return;
  }
  try {
    const trustedHosts = confirmedHosts();
    known.value = trustedHosts[0] || "";
    show(assess(message.value, { knownGoodDomains: trustedHosts }), message.value, trusted.value, trustedHosts);
  } catch (err) {
    result.hidden = true;
    const detail = err instanceof Error ? err.message : "unknown error";
    status.textContent = "We could not finish the check. Nothing was sent. Try the message again, or ask someone you trust to read it with you.";
    console.error("assess failed", detail);
  }
});

document.querySelector("#example").addEventListener("click", () => {
  delete trusted.dataset.cut;
  delete message.dataset.cut;
  referenceTouched = false;
  trusted.value = EXAMPLE_TRUSTED;
  message.value = EXAMPLE_MESSAGE;
  showReference();
  status.textContent = "This example is made up. Read the website above, then press Look at these two.";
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
  delete trusted.dataset.cut;
  delete message.dataset.cut;
  referenceTouched = false;
  showReference();
  result.hidden = true;
  status.textContent = "Cleared. The boxes are empty. Start again with the steps at the top.";
  trusted.focus();
});

function showBills() {
  document.querySelector("#more-help").open = true;
  document.querySelector("#bill-tools").open = true;
}

function revealDestination() {
  const target = document.getElementById(location.hash.slice(1));
  if (target === form) showBills();
  if (target?.matches("#more-help details")) {
    document.querySelector("#more-help").open = true;
    target.open = true;
    target.scrollIntoView({ block: "start" });
  }
}

window.addEventListener("hashchange", revealDestination);
revealDestination();

function loadMessageIntoBox(text, sourceLabel) {
  showBills();
  const placed = placeIn(message, text, false);
  if (placed === "empty") {
    status.textContent = "There were no words to put in the box. Shade the email, choose Copy, then come back.";
    return;
  }
  if (placed === "cut") {
    status.textContent = cutReason();
    message.focus();
    return;
  }
  if (trusted.value.trim() === "") {
    status.textContent = `${sourceLabel} If you have an old bill, put it on the left.`;
    trusted.focus();
  } else {
    status.textContent = sourceLabel;
    message.focus();
  }
}

async function pasteInto(box, intoMessage) {
  if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
    status.textContent = "The button could not get the words. Click inside the box, right-click, and choose Paste.";
    box.focus();
    return;
  }
  try {
    const clip = await navigator.clipboard.readText();
    if (intoMessage) loadMessageIntoBox(clip, "The new message is in the box on the right.");
    else if (!clip.trim()) status.textContent = "Nothing is copied yet. Shade the words in the email, choose Copy, then press the button again.";
    else {
      const placed = placeIn(trusted, clip, false);
      status.textContent = placed === "cut"
        ? cutReason()
        : "The old bill is in the box on the left. Read the website above before you look.";
    }
  } catch (err) {
    status.textContent = "The button was blocked. Click inside the box, right-click, and choose Paste.";
    console.error("clipboard read refused", err instanceof Error ? err.message : "unknown error");
    box.focus();
  }
}

async function loadEmailFile(file, intoMessage) {
  let raw = "";
  try {
    raw = await file.text();
  } catch (err) {
    status.textContent = "That file could not be read.";
    console.error("file read failed", err instanceof Error ? err.message : "unknown error");
    return;
  }
  const emailFile = file.name.toLowerCase().endsWith(".eml") || file.type === "message/rfc822";
  if (emailFile) {
    const parsed = parseEml(raw);
    if (!parsed.ok) {
      status.textContent = parsed.reason;
      return;
    }
    const label = parsed.truncated
      ? "Only part of that email is in the box. It was too long, so nothing will be scored. Clear the box and copy a shorter part."
      : "Loaded from email file, including the From line.";
    const box = intoMessage ? message : trusted;
    placeIn(box, parsed.text, parsed.truncated);
    status.textContent = label;
    if (!parsed.truncated && box === trusted) status.textContent = `${label} Read the website above before you look.`;
    return;
  }
  if (intoMessage) loadMessageIntoBox(raw, "Loaded from file.");
  else {
    const placed = placeIn(trusted, raw, false);
    status.textContent = placed === "cut"
      ? cutReason()
      : "Loaded from file. Read the website above before you look.";
  }
}

function bindFile(buttonId, inputId, intoMessage) {
  const input = document.querySelector(inputId);
  document.querySelector(buttonId).addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    input.value = "";
    if (file) loadEmailFile(file, intoMessage);
  });
}

function watchDrop(box, intoMessage) {
  box.addEventListener("dragover", (event) => {
    event.preventDefault();
  });
  box.addEventListener("drop", (event) => {
    event.preventDefault();
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) {
      loadEmailFile(file, intoMessage);
      return;
    }
    const text = (event.dataTransfer && event.dataTransfer.getData("text/plain")) || "";
    if (intoMessage) loadMessageIntoBox(text, "Loaded the dropped text.");
    else if (text.trim()) {
      const placed = placeIn(trusted, text, false);
      status.textContent = placed === "cut" ? cutReason() : "Loaded the dropped text. Read the website above before you look.";
    }
  });
}

document.querySelector("#paste-trusted").addEventListener("click", () => pasteInto(trusted, false));
document.querySelector("#paste-message").addEventListener("click", () => pasteInto(message, true));
bindFile("#file-trusted", "#pick-trusted", false);
bindFile("#file-message", "#pick-message", true);
watchDrop(trusted, false);
watchDrop(message, true);

trusted.addEventListener("input", () => {
  if (trusted.value.trim() === "") delete trusted.dataset.cut;
  referenceTouched = false;
  showReference();
});

known.addEventListener("input", () => {
  referenceTouched = true;
  showReference();
});

message.addEventListener("input", () => {
  if (message.value.trim() === "") delete message.dataset.cut;
});

window.addEventListener("paste", (event) => {
  if (document.querySelector("dialog[open]")) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT") return;
  const text = (event.clipboardData && event.clipboardData.getData("text/plain")) || "";
  if (!text.trim()) return;
  event.preventDefault();
  loadMessageIntoBox(text, "Pasted into the new message.");
});

async function absorbIncoming() {
  const hash = location.hash || "";
  if (hash.startsWith("#msg=")) {
    showBills();
    let text = "";
    try {
      text = decodeURIComponent(hash.slice(5));
    } catch (err) {
      status.textContent = "That link could not be read. You can choose what happened on the home page.";
      status.focus();
      console.error("hash decode failed", err instanceof Error ? err.message : "unknown error");
    }
    history.replaceState(null, "", location.pathname + location.search);
    if (text.trim()) loadMessageIntoBox(text, "Loaded from the Second Look browser button.");
    return;
  }
  if (hash !== "#shared") return;
  showBills();
  history.replaceState(null, "", location.pathname + location.search);
  const worker = navigator.serviceWorker && navigator.serviceWorker.controller;
  if (!worker) {
    status.textContent = "The shared message was not waiting. You can choose what happened on the home page.";
    status.focus();
    return;
  }
  const shared = await new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(""), 1500);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(typeof event.data?.text === "string" ? event.data.text : "");
    };
    worker.postMessage({ type: "claim-share" }, [channel.port2]);
  });
  if (shared.trim()) loadMessageIntoBox(shared, "Loaded from Share.");
  else {
    status.textContent = "Nothing was shared. You can choose what happened on the home page.";
    status.focus();
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((err) => {
    console.error("service worker registration failed", err instanceof Error ? err.message : "unknown error");
  });
}
absorbIncoming();
showReference();

