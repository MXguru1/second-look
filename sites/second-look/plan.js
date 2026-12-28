export function plan(risks) {
  const device = risks.includes("device");
  return [
    ...(device ? ["isolate"] : []),
    ...(!risks.length ? ["verify"] : []),
    ...(device || risks.includes("paid") || risks.includes("identity") ? ["bank"] : []),
    ...(device || risks.includes("login") ? ["accounts"] : []),
    ...(risks.includes("identity") ? ["identity"] : []),
    ...(device ? ["repair"] : []),
    "report",
  ];
}
