export const questions = [
  { id: "shared", prompt: "Have you already sent money, shared private details or given someone device access?" },
  { id: "request", prompt: "Did they ask for money, a code, personal information or access to a device?" },
  { id: "initiated", prompt: "Did you start this contact yourself?" },
  { id: "verified", prompt: "Have you checked who they are through a separate contact you already trust?" },
  { id: "pressure", prompt: "Do you feel rushed into a decision?" },
  { id: "isolation", prompt: "Are they discouraging you from talking to someone else?" }
];

function concern(value, trigger) {
  return value === trigger || value === "unsure";
}

export function guidance(answers) {
  const steps = [];
  if (concern(answers.shared, "yes")) {
    steps.push({
      id: "recover",
      reason: answers.shared === "yes" ? "You’ve already shared something" : "You’re unsure what was shared",
      action: "If someone controls your device, disconnect it from the internet and use another trusted device. If money or bank details may be involved, call your bank now using the number on your card."
    });
  }
  if (concern(answers.request, "yes")) {
    steps.push({
      id: "protect",
      reason: answers.request === "yes" ? "They asked for money, details or access" : "The request is unclear",
      action: "Hold off on payments or access approvals. Keep passwords and codes private. Confirm the specific request separately, even if you recognise the person."
    });
  }
  const unexpected = concern(answers.initiated, "no");
  if (unexpected || concern(answers.verified, "no")) {
    steps.push({
      id: "verify",
      reason: unexpected ? "The contact was unexpected or you’re unsure who started it" : "Their identity is still uncertain",
      action: "Use a saved number or an official app you open yourself. Ask whether they made this request. Avoid links and contact details they supplied."
    });
  }
  if (concern(answers.isolation, "yes")) {
    steps.push({
      id: "support",
      reason: answers.isolation === "yes" ? "They discouraged a second opinion" : "You’re unsure about keeping this private",
      action: "If it’s safe, speak privately with someone you choose. You can ask for help without forwarding the original message."
    });
  }
  if (concern(answers.pressure, "yes")) {
    steps.push({
      id: "time",
      reason: answers.pressure === "yes" ? "You feel rushed" : "You’re unsure about the pressure",
      action: "For immediate danger, get emergency help first. For a payment or account decision, give yourself time to check the deadline independently."
    });
  }
  if (!steps.length && questions.some(({id}) => ["yes", "no"].includes(answers[id]))) {
    return [{
      id: "check", reason: "A check you can still make",
      action: "Your answers alone cannot confirm the request. Before sending money or private details, check the request through a contact you already trust."
    }];
  }
  return steps;
}
