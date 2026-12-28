export const topics = [
  { id: "identity", label: "Who is really contacting me", matches: ["family", "voice"] },
  { id: "money", label: "A payment or change of bank details", matches: ["payment", "bank", "gift"] },
  { id: "rush", label: "Pressure to act quickly", matches: ["rush"] },
  { id: "secrecy", label: "Pressure to keep things secret", matches: ["secrecy", "isolation"] },
  { id: "trust", label: "Pressure involving affection or trust", matches: ["relationship"] },
  { id: "code", label: "A request for a private code", matches: ["code"] },
  { id: "access", label: "Access to my device", matches: ["access"] },
  { id: "offer", label: "A job or investment offer", matches: ["job", "investment"] },
  { id: "recovery", label: "An offer to recover money", matches: ["recovery"] }
];

const requests = [
  ["check", "Could you help me check this independently before I decide what to do?"],
  ["call", "Could you call me on the number you already have for me?"],
  ["sit", "Could you sit with me while I work out what to do next?"]
];

export function suggestions(hits) {
  const ids = new Set(hits.map(hit => hit.id));
  return topics.filter(topic => topic.matches.some(id => ids.has(id))).map(topic => topic.id);
}

export function draft(selected, request) {
  const concerns = topics.filter(topic => selected.includes(topic.id));
  const ask = requests.find(([id]) => id === request) ?? requests[0];
  return [
    "I’d appreciate a second opinion.",
    ...(concerns.length ? ["I’d like help checking the following.", concerns.map(topic => "• " + topic.label).join("\n")] : []),
    ask[1]
  ].join("\n\n");
}
