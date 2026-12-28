import { initial, current, move } from "./guided.js";

const byId = id => document.getElementById(id);
const guide = byId("guide");
const control = action => guide.querySelector('[data-pick="' + action + '"]');
const destinations = {
  "device-help": ["./recovery.html", "Get device and account recovery steps"],
  recover: ["./recovery.html", "Choose what I need to protect"],
  "call-help": ["./now.html", "Help me pause the conversation"],
  general: ["./on-my-own.html", "See how to check on my own"]
};
let state = initial;

function show(view) {
  const question = view.type === "question";
  const emergency = ["emergency", "danger-check"].includes(view.id);
  guide.dataset.stage = view.id;
  byId("counter").textContent = question
    ? "Optional · " + view.number + " of " + view.total
    : emergency ? "Safety first" : "Your next step";
  byId("track").hidden = !question;
  [...byId("track").children].forEach((bar, i) => bar.classList.toggle("reached", i < view.number));
  byId("prompt").textContent = view.title;
  byId("explain").textContent = view.text;
  byId("words").hidden = view.id !== "pause";
  byId("answers").hidden = !question;
  byId("tools").hidden = question && !state.answers.length;
  control("continue").hidden = view.type !== "pause";
  control("continue").textContent = emergency ? "Continue only if it’s safe" : "Continue when ready";
  control("finish").hidden = view.type === "result" || emergency;
  const step = byId("step");
  const destination = destinations[view.id];
  step.hidden = !destination;
  step.textContent = destination?.[1] ?? "";
  if (destination) step.setAttribute("href", destination[0]);
  else step.removeAttribute("href");
}

guide.addEventListener("click", event => {
  const action = event.target.closest("button[data-pick]");
  if (!action) return;
  state = move(state, action.dataset.pick);
  show(current(state));
  byId("prompt").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (byId("prompt").getBoundingClientRect().bottom > window.innerHeight) {
    byId("prompt").scrollIntoView({ block: "start" });
  }
});

function clear() {
  state = initial;
  show(current(state));
}

window.addEventListener("pagehide", clear);
clear();
byId("fallback").hidden = true;
guide.hidden = false;
