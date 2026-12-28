const prompts = [
  ["danger", "Is anyone in immediate danger?", "Think about physical danger, serious injury or an emergency happening now."],
  ["live", "Are you still on a call or in a chat with them?", "You can pause. You don’t owe anyone an explanation."],
  ["device", "Can they see your screen or control your device?", "This could include screen sharing or someone moving the pointer for you."],
  ["shared", "Have you sent money or shared private details?", "This includes passwords, codes or an identity document. You don’t need to tell us which."]
];

const pauses = {
  "danger-check": ["Put safety first", "If someone may be in immediate danger, call 000 in Australia or your local emergency number now. Don’t wait to finish this guide."],
  pause: ["You can end the conversation", "If it’s safe, hang up or stop replying. Don’t send money, read out a code or approve a sign-in for them."],
  safer: ["Use another safe device", "If they can see or control this device, use another one for calls and banking if you can. If changing settings could put you at risk, leave them alone."]
};

const results = {
  emergency: ["Get emergency help now", "Call 000 in Australia or your local emergency number. Don’t wait for a reply or finish a checklist."],
  "device-help": ["Protect your device and accounts", "If it’s safe, disconnect a device they control from the internet. Use another safe device for recovery. If money or banking details are involved, call your bank now."],
  recover: ["Protect what you may have shared", "For money, banking details or banking codes, call your bank now using the number on your card. For a password or ID, use the recovery checklist on a safe device."],
  "call-help": ["Take time before replying", "If it’s safe, end the call or chat. Keep codes private and pause payments. Check the request through an official app you open yourself."],
  general: ["Check separately before acting", "Pause payments and approvals. Keep codes private. Open the organisation’s official app yourself or use a number on a statement you already have. Avoid links and numbers they sent you."]
};

export const initial = { answers: [], paused: false, finished: false };
const possible = value => value === "yes" || value === "unsure";

function priority([, live, device, shared]) {
  if (possible(device)) return "device-help";
  if (possible(shared)) return "recover";
  return possible(live) ? "call-help" : "general";
}

export function current({answers, paused, finished}) {
  const index = answers.length;
  if (answers[0] === "yes") return describe("result", "emergency");
  if (finished || index === prompts.length) return describe("result", priority(answers));
  if (paused) return describe("pause", ["danger-check", "pause", "safer"][index - 1]);
  const [id, title, text] = prompts[index];
  return { type: "question", id, title, text, number: index + 1, total: prompts.length };
}

function describe(type, id) {
  const [title, text] = (type === "pause" ? pauses : results)[id];
  return { type, id, title, text };
}

export function move(state, command) {
  if (command === "reset") return initial;
  if (command === "back") {
    if (state.finished) return { ...state, finished: false };
    return { ...initial, answers: state.answers.slice(0, -1) };
  }
  const view = current(state);
  if (view.type === "result") return state;
  if (command === "finish" && view.id !== "danger-check") return { ...state, finished: true };
  if (view.type === "pause") return command === "continue" ? { ...state, paused: false } : state;
  if (!["yes", "no", "unsure", "skip"].includes(command)) return state;
  const answers = [...state.answers, command];
  const paused = possible(command) && answers.length < prompts.length;
  return { ...initial, answers, paused };
}
