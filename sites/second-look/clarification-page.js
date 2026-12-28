import { questions } from "./clarification.js";
import { assistance } from "./assistance-options.js";

const panel = document.querySelector("#clarification");
const disclosure = panel.querySelector("details");
const initialTitle = disclosure.querySelector("summary b").textContent;
const standalone = panel.hasAttribute("data-standalone");
const fields = panel.querySelector("#answer-fields");
const results = panel.querySelector("#answer-results");
const list = panel.querySelector("ol");
const urgent = panel.querySelector("#shared-help");
const clear = panel.querySelector("#clear-answers");
const show = panel.querySelector("#show-steps");
const progress = panel.querySelector("#answer-count");
const skip = panel.querySelector("#general-now");
const contact = panel.querySelector("#contact-questions");
const pressure = panel.querySelector("#pressure-questions");
const heading = results.querySelector("#answer-title");
const options = [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"], ["skip", "Skip"]];

function question({ id, prompt }) {
  const field = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = prompt;
  const choices = document.createElement("div");
  for (const [value, title] of options) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.autocomplete = "off";
    input.name = id;
    input.value = value;
    label.append(input, title);
    choices.append(label);
  }
  field.append(legend, choices);
  if (id === "shared") field.append(urgent);
  return field;
}

function stepCard(step) {
  const item = document.createElement("li");
  const title = document.createElement("strong");
  title.textContent = step.reason;
  const action = document.createElement("p");
  action.textContent = step.action;
  item.append(title, action);
  if (step.id === "recover") {
    const link = document.createElement("a");
    link.href = "./recovery.html";
    link.textContent = "Open the recovery checklist";
    item.append(link);
  }
  return item;
}

function updateGroup(group) {
  const count = group.querySelectorAll("input:checked:not([value=skip])").length;
  group.querySelector("summary span").textContent = count ? count + " of 2 answered" : "2 optional questions";
}

function refresh(changed) {
  const selected = [...fields.querySelectorAll("input:checked")];
  const state = assistance(Object.fromEntries(selected.map(input => [input.name, input.value])));
  if (changed?.name === "request" && !contact.querySelector("input:checked")) {
    contact.open = state.suggestContact;
  }
  updateGroup(contact);
  updateGroup(pressure);
  const recovery = state.actions[0]?.id === "recover";
  urgent.hidden = !recovery;
  urgent.querySelector("p").textContent = recovery ? state.actions[0].action : "";
  list.replaceChildren(...state.actions.map(stepCard));
  list.hidden = state.general;
  heading.textContent = state.title;
  results.querySelector("#answer-context").textContent = state.context;
  results.querySelector("#general-steps").hidden = !state.general;
  results.querySelector("#possible-recovery").hidden = !state.offerRecovery;
  results.hidden = state.general;
  skip.hidden = !state.general;
  show.textContent = state.general ? "Show general steps" : "Show my steps";
  clear.hidden = !selected.length;
  panel.querySelector("#edit-answers").textContent = state.general ? "Answer optional questions" : "Review answers";
  disclosure.querySelector("summary b").textContent = state.general ? initialTitle : "Review or change your answers";
  progress.textContent = state.general
    ? "No answers needed. You can see general steps now."
    : state.answered + " of " + questions.length + " answered. Your steps are ready.";
}

function clearAnswers() {
  for (const input of fields.querySelectorAll("input:checked")) input.checked = false;
  contact.open = false;
  pressure.open = false;
  disclosure.open = standalone;
  refresh();
}

const starting = panel.querySelector("#starting-questions");
for (const item of questions) {
  const group = { initiated: contact, verified: contact, pressure, isolation: pressure }[item.id];
  (group || starting).append(question(item));
}
fields.addEventListener("change", event => refresh(event.target));
function showSteps() {
  disclosure.open = false;
  results.hidden = false;
  skip.hidden = true;
  heading.focus();
  heading.scrollIntoView({ block: "start" });
}
show.addEventListener("click", showSteps);
skip.addEventListener("click", showSteps);
document.querySelector("#edit-answers").addEventListener("click", () => {
  disclosure.open = true;
  disclosure.querySelector("summary").focus();
  disclosure.scrollIntoView({ block: "start" });
});
clear.addEventListener("click", () => {
  clearAnswers();
  disclosure.querySelector("summary").focus();
});
if (standalone) {
  window.addEventListener("pagehide", clearAnswers);
  window.addEventListener("pageshow", clearAnswers);
} else {
  panel.addEventListener("check-reset", clearAnswers);
}
clearAnswers();
panel.hidden = false;
