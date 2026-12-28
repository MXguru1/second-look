import { nextSteps } from "./guide.js";

const guide = document.querySelector("#questions");
const answers = [...guide.querySelectorAll("input")];
const steps = [...guide.querySelectorAll("[data-step]")];
const title = document.querySelector("#guide-title");

function update() {
  const chosen = answers.filter(input => input.checked).map(input => input.value);
  const active = nextSteps(chosen);
  for (const step of steps) step.hidden = !active.includes(step.dataset.step);
  title.textContent = chosen.length ? "Start here" : "If none apply or you’re unsure";
}

function reset() {
  for (const answer of answers) answer.checked = false;
  update();
}

guide.addEventListener("change", update);
document.querySelector("#show-guide").addEventListener("click", () => {
  title.focus();
  title.scrollIntoView({ block: "start" });
});
document.querySelector("#reset-guide").addEventListener("click", () => {
  reset();
  answers[0].focus();
});
window.addEventListener("pagehide", reset);
reset();
guide.hidden = false;
