// Ordered by the action to interrupt first. Only fixed phrases can become excerpts.
const rules = [
  {
    id: "access",
    alternative: "A support agent you contacted may be explaining a screen-sharing feature.",
    unknown: "Did you start the support session through an official channel?",
    title: "Device access",
    phrases: ["share your screen", "allow remote access", "install AnyDesk", "download TeamViewer", "give me remote access", "control of my computer", "control of the computer"],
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
    phrases: ["safe account", "secure holding account", "move your savings", "different beneficiary", "transfer your balance"],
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
    phrases: ["guaranteed returns", "risk-free profit", "pay tax to withdraw", "unlock your profits", "guaranteed profit", "losses are impossible", "release charge", "fee to release"],
    why: "A displayed balance or promised return does not prove you can withdraw money.",
    action: "Pause deposits and fees. Verify the provider independently before going further."
  },
  {
    id: "gift",
    alternative: "Someone may be organising a genuine present.",
    unknown: "Who requested the purchase, and are they asking for the card codes?",
    title: "Gift card payment",
    phrases: ["buy gift cards", "pay with gift cards", "buy a gift card", "send the gift card codes", "prepaid voucher numbers"],
    why: "Someone with the card code may spend its balance immediately.",
    action: "Keep the codes and photos private. Check the request through a trusted contact."
  },
  {
    id: "family",
    alternative: "Someone you know may have changed phones.",
    unknown: "Have you confirmed their identity through a different contact you already know?",
    title: "A changed contact number",
    phrases: ["this is my new number", "my phone broke", "lost my phone", "save my new number", "switched sims", "unfamiliar chat account"],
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
    action: "For an emergency, get help first. Check identity on a number you already trust before sending anything."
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
    phrases: ["keep this between us", "do not tell anyone", "don't tell anyone", "don't tell the bank", "do not discuss this", "hide these payments", "speak to nobody", "cut off contact", "hide this"],
    why: "Secrecy can cut you off from a useful second opinion.",
    action: "Choose someone you trust and talk to them privately."
  },
  {
    id: "rush",
    alternative: "An emergency or deadline may be genuine.",
    unknown: "Can the organisation confirm the deadline through its usual contact channel?",
    title: "Pressure to hurry",
    phrases: ["act now", "immediately", "right away", "within 24 hours", "final notice", "urgent", "asap"],
    why: "Deadlines can be real. They can also push you to skip a check.",
    action: "If anyone is in danger, get urgent help first. Verify payment or account requests independently."
  }
];

const hazard = /\b(?:smoke alarm|fire alarm|building on fire|evacuat\w*|flood\w*|rising water|higher ground|fallen power line|gas leak|ambulance|emergency services|immediate danger|cannot breathe|can['’]t breathe|chest pain|serious injury|unconscious|life.threatening)\b/i;
const financial = /\b(?:money|bank\w*|pay\w*|paid|balance|transfer\w*|funds?|savings|cash|loan|gift cards?|vouchers?|debt|borrow\w*|deposit|rent|fee|invoice|receipt|wire\w*|cover|bill|refund|account|invest\w*|profit\w*|withdraw\w*)\b/i;
const sensitive = /\b(?:codes?|otp|password|log[ -]?in|access|install|link|identity|pin|wallet|crypto|screen)\b/i;
const education = /\b(?:warns? (?:against|about)|beware of|example of (?:a )?warning|a (?:common )?scam(?:mer)? (?:might|begins|may)|scammers (?:mention|offer|say|ask)|(?:training video|lesson|safety guide|poster|workshop|slide|newsletter|article|fraud education) (?:quotes|covers|explains|warns|says))\b[^.!?;\n]{0,82}$/i;
const negated = /\b(?:never|do\s+not|don['’]t|should\s+not|shouldn['’]t|must\s+not|avoid)\s+(?:ever\s+)?$/i;
const routine = /\b(?:appointment|clinic|veterinarian|vet|library|maintenance|road closure|dinner|refund|shift|processed|school|plumber|water pipe|tap|tap off|train|bus|birthday)\b/i;

export function safetyContext(text) {
  return hazard.test(text.replace(/\s+/g, " "));
}

function relevant(id, phrase, before, nearby, text) {
  if (negated.test(before)) return false;
  const direct = /\b(?:but|instead|now please|however|then|and now)\b/i;
  const lead = before.split(/[.!?;\n]|\b(?:but|instead|however|then)\b/i).at(-1);
  if (education.test(lead) && !direct.test(lead) && !/\b(?:please|you must)\s+$/i.test(lead)) return false;
  const money = financial.test(nearby);
  if (id === "rush") {
    if (safetyContext(text) && !money && !sensitive.test(nearby)) return false;
    if (routine.test(nearby) && !sensitive.test(nearby) &&
        (!money || /\b(?:processed|library|refund should)\b/i.test(nearby)) &&
        !/\b(?:send|transfer|wire|buy|deposit|pay)\b/i.test(nearby)) return false;
  }
  if (id === "access" && /share\s+your\s+screen/i.test(phrase) &&
      /\b(?:presentation|team meeting|workshop)\b/i.test(nearby) && !money &&
      !/\b(?:login|password|code|remote|install)\b/i.test(nearby)) return false;
  if (id === "relationship" && !/^if you |^prove your/i.test(phrase) && !money) return false;
  if (id === "family" && /^(?:switched|unfamiliar)/i.test(phrase) && !money && !sensitive.test(nearby)) return false;
  if (id === "investment" && /release/i.test(phrase) && !/\b(?:savings|money|account|funds|earnings|withdraw\w*|invest\w*|balance|profits?)\b/i.test(nearby)) return false;
  if (id === "job" && /get started/i.test(phrase) && !/\b(?:work|recruit\w*|job|earn\w*|shift|tasks?)\b/i.test(nearby)) return false;
  if (id === "bank" && /reserve|protection fund/i.test(phrase) && !/\b(?:move\w*|transfer\w*|sent|send|put)\b/i.test(nearby)) return false;
  if (money || sensitive.test(nearby)) return true;
  if (id === "secrecy" && /\b(?:surprise|party|film|movie|spoiler|staffing|birthday)\b/i.test(nearby)) return false;
  if (id === "family" && /\b(?:pool|family group|returned it)\b/i.test(nearby)) return false;
  if (id === "voice" && /\b(?:cold|hoarse|sore throat)\b/i.test(nearby)) return false;
  return true;
}

// Only bounded, fixed vocabulary may enter an excerpt. Never capture intervening free text.
const variants = {
  relationship: /(?:a (?:real|true|good) (?:friend|partner|boyfriend|girlfriend|spouse) would|(?:leave|abandon|dump)(?: me| you)? unless|(?:never|hardly) cared|(?:owe|owed) (?:them|me) money for|guilty (?:for|about) (?:asking|refusing)|(?:relationship|friendship) (?:is|will be) over)/,
  job: /(?:pay a )?deposit (?:before (?:i|you) can (?:work|start|earn)|to (?:begin|start|unlock) (?:work|tasks|the job)|to get started)/,
  code: /(?:digits|code|number) from (?:my|your|the) (?:login|sign-in|banking|verification) (?:message|alert|text)/,
  bank: /(?:temporary|protected|emergency) (?:protection fund|reserve|holding account)/,
  recovery: /(?:prepay|pay for) (?:a|the) (?:tracing|recovery|refund) service/,
  gift: /(?:numbers|codes) (?:off|from) the back of (?:retail vouchers|gift cards)/,
  payment: /cover (?:a stranger['’]s|my|the|their) (?:bill|invoice|debt)/
};

function createInspector(entries) {
  const patterns = entries.map(({id, phrases}) => {
    const words = phrases.map(p => p.replaceAll("'", "['’]"));
    if (variants[id]) words.push(variants[id].source);
    return new RegExp("\\b(?:" + words.join("|").replaceAll(" ", "\\s+") + ")\\b", "gi");
  });
  return (text, message = 1, offset = 0) => entries.flatMap(({ id, title, why, action, alternative, unknown }, index) => {
    for (const match of text.matchAll(patterns[index])) {
      const before = text.slice(Math.max(0, match.index - 140), match.index).replace(/[^\S\r\n]+/g, " ");
      const nearby = (before + match[0] + text.slice(match.index + match[0].length,match.index + match[0].length + 120)).replace(/\s+/g," ");
      if (!relevant(id, match[0].replace(/\s+/g," "), before, nearby, text)) continue;
      const start = offset + match.index;
      const source = { message, start, end: start + match[0].length };
      return [{ id, title, why, action, quote: match[0], alternative, unknown, source, status: "unverified" }];
    }
    return [];
  });
}

export const inspectMessage = createInspector(rules);
const additional = createInspector([
  {
    id: "isolation",
    alternative: "Someone may want privacy about a sensitive family matter.",
    unknown: "Are you being discouraged from seeking help before making a decision?",
    title: "Keeping family or friends out",
    phrases: ["don't tell your family", "do not tell your family", "don't tell your friends", "don't tell your parents", "keep us a secret"],
    why: "Keeping a request private can make it harder to get a second opinion.",
    action: "Talk to someone you trust before making a decision."
  },
  {
    id: "payment",
    alternative: "The person may be reminding you about an agreed expense.",
    unknown: "Do you recognise the expense and have you confirmed the recipient independently?",
    title: "Money mentioned or requested",
    phrases: ["send me money", "send money", "send me the money", "i need the money", "transfer the money", "lend me money", "wire me money", "pay me back", "cover a debt", "demand a loan", "money wired abroad"],
    why: "A request for money may be genuine. Check who is asking and why.",
    action: "Pause payment and confirm the request using a contact you already trust."
  }
]);

const context = ["isolation", "secrecy", "relationship", "family", "voice", "rush", "recovery", "investment"];
const priority = ["access", "code", "bank", "gift", "job", "payment"];

function changes(timeline) {
  const previous = new Map();
  const links = [];
  let lastRequest;
  for (const { number, hits } of timeline) {
    const request = hits.find(hit => priority.includes(hit.id));
    if (request) {
      for (const earlier of previous.values()) {
        links.push({ from: earlier.number, to: number, before: earlier.title, after: request.title });
      }
      previous.clear();
      if (lastRequest && lastRequest.id !== request.id) {
        links.push({ from: lastRequest.number, to: number, before: lastRequest.title, after: request.title });
      }
      lastRequest = { number, id: request.id, title: request.title };
    }
    for (const hit of hits) {
      if (context.includes(hit.id)) previous.set(hit.id, { number, title: hit.title });
    }
  }
  return links;
}

export function inspectConversation(text) {
  if (text.length > 12000) return { error: "Use up to 12,000 characters. Nothing was checked." };
  const lines = [...text.matchAll(/[^\r\n]+/g)].filter(match => match[0].trim());
  if (lines.length < 2 || lines.length > 50) {
    return { error: "Enter 2 to 50 messages, one per line. Blank lines are ignored." };
  }
  const timeline = lines.map((match, index) => {
    const number = index + 1;
    const hits = [...inspectMessage(match[0], number, match.index), ...additional(match[0], number, match.index)];
    return { number, hits };
  });
  const positions = new Map();
  for (const row of timeline) {
    for (const { title } of row.hits) {
      positions.set(title, [...(positions.get(title) ?? []), row.number]);
    }
  }
  const repeats = [...positions].filter(([, numbers]) => numbers.length > 1)
    .map(([title, numbers]) => ({ title, positions: numbers }));
  const hits = timeline.flatMap(row => row.hits);
  const urgent = priority.map(id => hits.find(hit => hit.id === id)).find(Boolean);
  return { timeline, links: changes(timeline), repeats, action: (urgent ?? hits[0])?.action ?? "" };
}
