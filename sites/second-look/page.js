import { assess } from "./signals/assess.js";
import { highlightSegments } from "./signals/highlight.js";

const EXAMPLE_DOMAIN = "harbourtimber.com.au";
const EXAMPLE_MESSAGE = [
  "From: Accounts <accounts@harb0urtimber.com.au>",
  "Subject: Urgent: bank details have changed",
  "",
  "Please pay invoice #4471 today to our new account.",
  "BSB 000-000 Account 00000000",
  "Do not call the old number, this is confidential.",
].join("\n");

const FLOOR_WORD = {
  high: "High risk",
  medium: "Medium risk",
  low: "Low risk",
  none: "No listed signal",
};

const form = document.querySelector("#desk");
const known = document.querySelector("#known");
const message = document.querySelector("#message");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const floor = document.querySelector("#floor");
const signals = document.querySelector("#signals");
const steps = document.querySelector("#steps");
const marked = document.querySelector("#marked");

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function show(verdict, source) {
  if (!verdict.ok) {
    result.hidden = true;
    status.textContent = verdict.reason;
    return;
  }
  status.textContent = "Scored in this browser. No request was made for a link in the paste.";
  result.hidden = false;
  floor.textContent = FLOOR_WORD[verdict.floor] ?? verdict.floor;
  floor.className = `floor ${verdict.floor}`;
  clearNode(signals);
  if (verdict.signals.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No listed signal fired. This is not a guarantee, and it is not a reason to pay.";
    signals.appendChild(item);
  }
  for (const signal of verdict.signals) {
    const item = document.createElement("li");
    item.textContent = signal.detail;
    signals.appendChild(item);
  }
  clearNode(steps);
  for (const step of verdict.steps) {
    const item = document.createElement("li");
    item.textContent = step;
    steps.appendChild(item);
  }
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
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const domains = known.value.trim() === "" ? [] : [known.value];
    show(assess(message.value, { knownGoodDomains: domains }), message.value);
  } catch (err) {
    result.hidden = true;
    const detail = err instanceof Error ? err.message : "unknown error";
    status.textContent = `The check failed closed: ${detail}`;
    console.error("assess failed", detail);
  }
});

document.querySelector("#example").addEventListener("click", () => {
  known.value = EXAMPLE_DOMAIN;
  message.value = EXAMPLE_MESSAGE;
  status.textContent = "Example filled. Press Assess. The shop and the domain are fictional.";
  result.hidden = true;
});

document.querySelector("#clear").addEventListener("click", () => {
  form.reset();
  result.hidden = true;
  status.textContent = "Cleared.";
});
