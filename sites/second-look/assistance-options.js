import { guidance, questions } from "./clarification.js";

function introduction(answers, actions) {
  if (!actions.length) {
    return "You don’t need to explain what happened. Choose any step that fits. These are general precautions.";
  }
  if (answers.verified === "yes" && actions.some(step => step.id !== "check")) {
    return "You checked who contacted you. If they asked you to do something, confirm that specific request separately, even with someone you know.";
  }
  if (Object.values(answers).includes("unsure")) {
    return "It’s OK to be unsure. You can act on what you remember and leave the rest unanswered. These steps can’t confirm who contacted you.";
  }
  return "Take this one step at a time. Your answers can’t confirm who contacted you or what they intended.";
}

export function assistance(input) {
  const answers = Object.fromEntries(questions
    .filter(({ id }) => ["yes", "no", "unsure"].includes(input[id]))
    .map(({ id }) => [id, input[id]]));
  const actions = guidance(answers);
  const answered = Object.keys(answers).length;
  return {
    answered,
    actions,
    general: answered === 0,
    title: answered ? "Based on your answers" : "General steps you can take",
    context: introduction(answers, actions),
    suggestContact: ["yes", "unsure"].includes(answers.request),
    offerRecovery: !answers.shared && answered > 0
  };
}
