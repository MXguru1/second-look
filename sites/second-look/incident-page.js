import { installFiles } from "./incident-files-ui.js";
import { MAX_ROWS } from "./incident-file.js";
import { balance, cents, describe, financial, kinds, ordered, report } from "./incident.js";

const byId = id => document.getElementById(id);
const form = byId("entry");
const kind = byId("kind");
const amount = byId("amount");
const note = byId("note");
const date = byId("date");
const audience = byId("audience");
const approved = byId("approved");
const preview = byId("preview");
const status = byId("status");
let rows = [];
let editing = null;

for (const [value, title] of Object.entries(kinds)) kind.add(new Option(title, value));

function configure() {
  const needsAmount = financial.includes(kind.value);
  amount.disabled = !needsAmount;
  byId("amount-label").hidden = !needsAmount;
  if (!needsAmount) amount.value = "";
  byId("prompt").textContent = ({
    evidence: "What is the original item and where is it kept?",
    done: "What did you complete? Include a case reference if useful.",
    next: "What still needs doing?",
    event: "What happened?"
  })[kind.value] ?? "Payment description or reference";
}

function enableOutput() {
  const allowed = approved.checked && !!preview.textContent && !editing;
  byId("download").disabled = byId("print").disabled = !allowed;
  document.body.classList.toggle("print-ready", allowed);
}

function updateReport() {
  approved.checked = false;
  preview.textContent = editing ? "" : report(rows, audience.value);
  byId("review").hidden = !preview.textContent;
  byId("empty").hidden = !!preview.textContent;
  byId("empty").textContent = editing ? "Save or cancel your edit before exporting."
    : "Select at least one entry to preview your report.";
  enableOutput();
}

function resetEntry() {
  editing = null;
  form.reset();
  kind.selectedIndex = 0;
  byId("heading").textContent = "Add an entry";
  byId("save").textContent = "Add to timeline";
  byId("cancel").hidden = true;
  configure();
}

function edit(row) {
  if ((note.value || amount.value || date.value) && !confirm("Discard the unfinished entry?")) return;
  editing = row;
  date.value = row.date;
  kind.value = row.kind;
  amount.value = row.amount ? (row.amount / 100).toFixed(2) : "";
  note.value = row.note;
  byId("heading").textContent = "Edit entry";
  byId("save").textContent = "Save changes";
  byId("cancel").hidden = false;
  status.textContent = "Edited entries must be selected again for export.";
  configure();
  updateReport();
  date.focus();
}

function card(row) {
  const item = document.createElement("li");
  const text = document.createElement("p");
  text.textContent = describe(row);
  const label = document.createElement("label");
  label.className = "tick";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.autocomplete = "off";
  box.checked = row.include;
  box.addEventListener("change", () => {
    rows = rows.map(entry => entry.id === row.id ? { ...entry, include: box.checked } : entry);
    updateReport();
  });
  label.append(box, "Include in report");
  const change = document.createElement("button");
  change.textContent = "Edit";
  change.addEventListener("click", () => edit(row));
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    if (!confirm("Remove this entry from the workspace?")) return;
    if (editing?.id === row.id) resetEntry();
    rows = rows.filter(entry => entry.id !== row.id);
    render();
    status.textContent = "Entry removed.";
  });
  item.append(text, label, change, remove);
  return item;
}

function render() {
  byId("save-file").disabled = !rows.length;
  byId("file-status").textContent = "";
  byId("workspace").hidden = rows.length === 0;
  byId("entries").replaceChildren(...ordered(rows).map(card));
  const count = value => rows.filter(row => row.kind === value).length;
  byId("progress").textContent = rows.length + " entries · " + count("evidence") + " evidence references · "
    + count("done") + " actions completed · " + count("next") + " follow-ups needed";
  byId("balance").hidden = !rows.some(row => financial.includes(row.kind));
  byId("balance").textContent = "All entries · AUD\n" + balance(rows);
  updateReport();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (!editing && rows.length >= MAX_ROWS) {
    status.textContent = "This workspace holds up to 1,000 entries. Save a copy before starting another.";
    return;
  }
  const value = amount.disabled ? null : cents(amount.value.trim());
  if (!amount.disabled && value === null) {
    status.textContent = "Enter a positive amount up to 999999999.99 without commas or a dollar sign.";
    amount.focus();
    return;
  }
  if (!note.value.trim()) {
    status.textContent = "Enter a short description.";
    note.focus();
    return;
  }
  const entry = { id: editing?.id ?? Symbol(), date: date.value, kind: kind.value,
    amount: value, note: note.value.trim(), include: false };
  rows = editing ? rows.map(row => row.id === editing.id ? entry : row) : [...rows, entry];
  status.textContent = editing ? "Entry updated. Select it again to include it." : "Added to your timeline.";
  resetEntry();
  render();
});

function clearAll() {
  rows = [];
  resetEntry();
  audience.selectedIndex = 0;
  status.textContent = "";
  render();
}

kind.addEventListener("change", configure);
byId("cancel").addEventListener("click", () => {
  resetEntry();
  status.textContent = "";
  updateReport();
});
byId("clear").addEventListener("click", () => {
  if (!confirm("Clear all entries and unfinished changes? This cannot be undone.")) return;
  clearAll();
  date.focus();
});
audience.addEventListener("change", updateReport);
approved.addEventListener("change", enableOutput);
byId("download").addEventListener("click", () => {
  if (!approved.checked || !preview.textContent || editing) return;
  const url = URL.createObjectURL(new Blob([preview.textContent], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.download = "second-look-report.txt";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
byId("print").addEventListener("click", () => {
  if (approved.checked && preview.textContent && !editing) window.print();
});
window.addEventListener("pagehide", clearAll);
window.addEventListener("pageshow", clearAll);
clearAll();
form.hidden = false;

installFiles({
  read: () => rows,
  unfinished: () => Boolean(editing || date.value || note.value || amount.value),
  replace(entries) {
    const restored = entries.map(entry => ({ ...entry, id: Symbol(), include: false }));
    resetEntry();
    audience.selectedIndex = 0;
    status.textContent = "";
    rows = restored;
    render();
  }
});
