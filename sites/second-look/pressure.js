// Ordered by the action to interrupt first. Only fixed phrases can become excerpts.
const rules = [
  {
    id: "access",
    alternative: "A support agent you contacted may be explaining a screen-sharing feature.",
    unknown: "Did you start the support session through an official channel?",
    title: "Device access",
    phrases: ["share your screen", "allow remote access", "install AnyDesk", "download TeamViewer", "give me remote access"],
    why: "Someone watching your screen could see private details or guide you through a payment.",
    action: "End the call. If they have control, disconnect the device and use another trusted device to get help."
  },
  {
    id: "code",
    alternative: "The message may quote a warning about someone asking for a code.",
    unknown: "What would the code authorise? Keep it private even if the sender sounds familiar.",
    title: "A request for a code",
    phrases: ["read me the verification code", "tell me the code", "send me the code", "send me your OTP", "read out the code", "give me the code", "share your code", "send the verification code"],
    why: "A one-time code may approve a login or payment.",
    action: "Keep the code private. Open the service yourself to check what was requested."
  },
  {
    id: "bank",
    alternative: "The message may describe an account or quote a fraud warning.",
    unknown: "Has your bank independently confirmed what’s happening to your account?",
    title: "Moving money for protection",
    phrases: ["safe account", "secure holding account", "move your savings", "transfer your balance"],
    why: "A caller may describe a transfer as a way to protect your money while directing it to someone else.",
    action: "Stop the transfer. Hang up and call your bank using the number on your card."
  },
  {
    id: "recovery",
    alternative: "You may be reading a refund policy or a reply to your own enquiry.",
    unknown: "Who is offering help, and are they asking for fees or access?",
    title: "A promise to recover money",
    phrases: ["recover your funds", "recover your stolen money", "get your money back", "recover your lost crypto"],
    why: "People who have already lost money can be targeted again with promises of recovery.",
    action: "Pause before paying a fee or sharing ID. Ask your bank about recovery options directly."
  },
  {
    id: "job",
    alternative: "The message may describe a training cost or quote a job advertisement.",
    unknown: "Can you confirm the employer and the payment terms independently?",
    title: "Paying to work",
    phrases: ["pay to unlock tasks", "top up to continue", "deposit to unlock tasks", "pay a training fee", "unlock your commission"],
    why: "A job offer can be used to collect deposits before you can access supposed earnings.",
    action: "Hold off on paying. Contact the employer through a website you find independently."
  },
  {
    id: "investment",
    alternative: "The wording may come from a discussion of risky investment claims.",
    unknown: "Who controls withdrawals, and have you independently checked the provider?",
    title: "Investment promises or withdrawal barriers",
    phrases: ["guaranteed returns", "risk-free profit", "pay tax to withdraw", "unlock your profits", "guaranteed profit"],
    why: "A displayed balance or promised return does not prove you can withdraw money.",
    action: "Pause deposits and fees. Verify the provider independently before going further."
  },
  {
    id: "gift",
    alternative: "Someone may be organising a genuine present.",
    unknown: "Who requested the purchase, and are they asking for the card codes?",
    title: "Gift card payment",
    phrases: ["buy gift cards", "pay with gift cards", "buy a gift card", "send the gift card codes"],
    why: "Someone with the card code may spend its balance immediately.",
    action: "Keep the codes and photos private. Check the request through a trusted contact."
  },
  {
    id: "family",
    alternative: "Someone you know may have changed phones.",
    unknown: "Have you confirmed their identity through a different contact you already know?",
    title: "A changed contact number",
    phrases: ["this is my new number", "my phone broke", "lost my phone", "save my new number"],
    why: "A familiar name on a new number can make it easy to assume who is writing.",
    action: "Try the old number or another family member before sending money."
  },
  {
    id: "voice",
    alternative: "A familiar person may genuinely be unable to speak.",
    unknown: "Can you reach that person independently? Text cannot authenticate a voice.",
    title: "A familiar voice or identity claim",
    phrases: ["it's me, i can't talk", "you know my voice", "it's me, don't call back"],
    why: "Familiar words or a familiar voice alone cannot establish identity. This check cannot detect synthetic audio.",
    action: "End the conversation and call back using a number you already trust."
  },
  {
    id: "relationship",
    alternative: "The words may be part of a disagreement or a quote from another conversation.",
    unknown: "Is someone making affection conditional on payment or another favour?",
    title: "Affection used as pressure",
    phrases: ["if you loved me", "if you really love me", "prove your love", "if you trusted me"],
    why: "Tying a decision to affection can make it harder to say no.",
    action: "Give yourself time. Talk it through with someone outside the relationship before sending anything."
  },
  {
    id: "secrecy",
    alternative: "A surprise or a personal matter may involve a request for privacy.",
    unknown: "Is someone trying to stop you from getting independent advice?",
    title: "Pressure to stay silent",
    phrases: ["keep this between us", "do not tell anyone", "don't tell anyone", "don't tell the bank", "do not discuss this"],
    why: "Secrecy can cut you off from a useful second opinion.",
    action: "Choose someone you trust and talk to them privately."
  },
  {
    id: "rush",
    alternative: "A genuine service deadline may be approaching.",
    unknown: "Can the organisation confirm the deadline through its usual contact channel?",
    title: "Pressure to hurry",
    phrases: ["act now", "immediately", "right away", "within 24 hours", "final notice", "urgent", "asap"],
    why: "Deadlines can be real. They can also push you to skip a check.",
    action: "Pause and confirm the deadline through a contact you already know."
  }
];

function compile(phrase) {
  const words = phrase.replaceAll("'", "['’]").replaceAll(" ", "\\s+");
  return new RegExp("\\b" + words + "\\b", "gi");
}

function excerpt(text, expressions) {
  for (const expression of expressions) {
    for (const match of text.matchAll(expression)) {
      const before = text.slice(Math.max(0, match.index - 40), match.index);
      if (!/\b(?:never|do not|don['’]t|should not|shouldn['’]t)\s+(?:ever\s+)?$/i.test(before)) {
        return { quote: match[0], index: match.index };
      }
    }
  }
  return null;
}

export function createInspector(entries) {
  const patterns = entries.map(rule => rule.phrases.map(compile));
  return (text, message = 1, offset = 0) => entries.flatMap(({ id, title, why, action, alternative, unknown }, index) => {
    const match = excerpt(text, patterns[index]);
    if (!match) return [];
    const start = offset + match.index;
    const source = { message, start, end: start + match.quote.length };
    return [{ id, title, why, action, quote: match.quote, alternative, unknown, source, status: "unverified" }];
  });
}

export const inspectMessage = createInspector(rules);
