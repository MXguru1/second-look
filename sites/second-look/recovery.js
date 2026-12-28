import { plan } from "./plan.js";

const form = document.querySelector("#risks");
const list = document.querySelector("#steps");
const title = document.querySelector("#plan");
const choices = [...form.querySelectorAll("input")];

function refresh() {
  const risks = choices.filter(input => input.checked).map(input => input.value);
  const active = plan(risks);
  for (const item of list.children) {
    item.hidden = !active.includes(item.id);
    item.querySelector("input").checked = false;
  }
  title.textContent = risks.length ? "Your next steps" : "If you haven’t shared anything";
  progress();
}

function progress() {
  const boxes = [...list.querySelectorAll("li:not([hidden]) input")];
  const count = boxes.filter(input => input.checked).length;
  document.querySelector("#count").textContent = count === boxes.length
    ? "Checklist complete. Keep monitoring your accounts."
    : count + " of " + boxes.length + " steps done";
}

form.addEventListener("change", refresh);
list.addEventListener("change", progress);
document.querySelector("#jump").addEventListener("click", () => title.focus());
document.querySelector("#restart").addEventListener("click", () => {
  form.reset();
  refresh();
  choices[0].focus();
});
window.addEventListener("pageshow", () => {
  form.reset();
  refresh();
});
refresh();
form.hidden = false;
