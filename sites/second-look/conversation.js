import { createInspector, inspectMessage } from "./pressure.js";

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
    phrases: ["send me money", "send money", "send me the money", "i need the money", "transfer the money", "lend me money", "wire me money", "pay me back"],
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
