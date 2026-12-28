import { topics, suggestions, draft } from "./circle.js";

const panel = document.querySelector("#circle");
const checker = document.querySelector("#checker");
const open = document.querySelector("#open-circle");
const ask = document.querySelector("#ask");
const note = document.querySelector("#note");
const reviewed = document.querySelector("#reviewed");
const copy = document.querySelector("#copy-note");
const print = document.querySelector("#print-note");
const feedback = document.querySelector("#feedback");
const boxes = topics.map(topic => {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = topic.id;
  input.autocomplete = "off";
  label.append(input, topic.label);
  document.querySelector("#topics").append(label);
  return input;
});

let suggested = [];

export function setConcerns(hits) {
  suggested = suggestions(hits);
}

function controls() {
  copy.disabled = print.disabled = !reviewed.checked;
  feedback.textContent = "";
}

function refresh() {
  reviewed.checked = false;
  controls();
  note.textContent = draft(boxes.filter(box => box.checked).map(box => box.value), ask.value);
}

function show() {
  for (const box of boxes) box.checked = suggested.includes(box.value);
  document.querySelector("#suggestion").textContent = suggested.length
    ? "Suggested from matching phrases. Uncheck anything that feels wrong or too personal."
    : "Choose any topics or leave them all blank for a general request.";
  ask.selectedIndex = 0;
  refresh();
  checker.hidden = true;
  panel.hidden = false;
  panel.querySelector("h1").focus();
  window.scrollTo(0, 0);
}

function discard() {
  panel.hidden = true;
  checker.hidden = false;
  for (const box of boxes) box.checked = false;
  ask.selectedIndex = 0;
  reviewed.checked = false;
  controls();
  note.textContent = "";
  document.querySelector("#suggestion").textContent = "";
}

open.addEventListener("click", show);
document.querySelector("#topics").addEventListener("change", refresh);
ask.addEventListener("change", refresh);
reviewed.addEventListener("change", controls);
document.querySelector("#omit").addEventListener("click", () => {
  for (const box of boxes) box.checked = false;
  refresh();
});
document.querySelector("#discard").addEventListener("click", () => {
  discard();
  if (location.hash === "#circle") history.replaceState(null, "", location.pathname + location.search);
  if (open.closest("[hidden]")) location.assign("./");
  else open.focus();
});

copy.addEventListener("click", async () => {
  if (!reviewed.checked || panel.hidden) return;
  const text = note.textContent;
  try {
    await navigator.clipboard.writeText(text);
    if (reviewed.checked && note.textContent === text) feedback.textContent = "Copied. Choose where to paste it. Nothing was sent.";
  } catch {
    if (!reviewed.checked || note.textContent !== text) return;
    const range = document.createRange();
    range.selectNodeContents(note);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = "Automatic copying was unavailable. Use Copy on the selected text.";
  }
});
print.addEventListener("click", () => {
  if (reviewed.checked && !panel.hidden) window.print();
});
window.addEventListener("pagehide", discard);
if (location.hash === "#circle") show();
