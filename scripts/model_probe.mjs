// Ask a model the demo's three questions, several times, and report what it did.
//
// It runs the copied runtime's own agent loop in Node, with the networks, tools and page
// checks from this repo, against an OpenAI-compatible endpoint. No browser and no servers:
// the two sites are read from disk, and the bridge frame is replaced by a direct call.
// It measures the model. It does not test the pages.
//
// Usage, from the repo root, after `python3 launcher.py lint` has copied signals/ into the sites:
//   node scripts/model_probe.mjs
//   node scripts/model_probe.mjs --base http://127.0.0.1:11434/v1 --model qwen2.5:7b --key local --runs 5
//
// Nothing is saved and nothing leaves this machine except the requests to --base.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DESK_DIR = path.join(ROOT, "sites", "second-look");
const SHOP_DIR = path.join(ROOT, "sites", "harbour-hardware");

function option(name, fallback) {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
}

const BASE = option("--base", "http://127.0.0.1:11434/v1").replace(/\/$/, "");
const MODEL = option("--model", "qwen2.5:7b");
const KEY = option("--key", "local");
const RUNS = Number(option("--runs", "5"));
if (!Number.isInteger(RUNS) || RUNS < 1) {
  console.error("error: --runs needs a whole number, 1 or more.");
  process.exit(1);
}
if (!existsSync(path.join(SHOP_DIR, "signals", "assess.js")) || !existsSync(path.join(DESK_DIR, "signals", "assess.js"))) {
  console.error("error: the sites have no copy of signals/. Run: python3 launcher.py lint");
  process.exit(1);
}

const load = (dir, file) => import(pathToFileURL(path.join(dir, file)).href);
const shopData = await load(SHOP_DIR, "shop-data.js");
const shopActions = await load(SHOP_DIR, "site-actions.js");
const deskActions = await load(DESK_DIR, "site-actions.js");
const deskBridge = await load(DESK_DIR, path.join("bridge", "bridge-actions.js"));
const { Engine } = await load(SHOP_DIR, path.join("runtime", "engine.js"));

// The addresses only label the two sites. The shop's partner address comes from its own data.
const SHOP = "http://localhost:8081";
const DESK = new URL(shopData.SECOND_LOOK_NETWORK).origin;
const SITES = new Map([[SHOP, SHOP_DIR], [DESK, DESK_DIR]]);

// Serve the two sites' published files from disk. Every other request is the model's.
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const dir = SITES.get(url.origin);
  if (!dir) return realFetch(input, init);
  const file = path.join(dir, decodeURIComponent(url.pathname));
  if (!file.startsWith(dir + path.sep) || !existsSync(file)) return new Response("not found", { status: 404 });
  return new Response(readFileSync(file), { status: 200, headers: { "Content-Type": "application/json" } });
};
// The runtime loads a site's actions through the page when it is on that page's origin.
// Naming another origin here makes it skip that, and the actions are registered below.
globalThis.location = { origin: "http://model-probe.invalid" };

/**
 * A fresh runtime for one site, with that site's actions registered by hand.
 * @param {string} base
 * @param {string} network
 * @param {(actions: { register: (definition: object) => void }) => void} registerTop
 */
function engineFor(base, network, registerTop) {
  const engine = new Engine({ originUrl: base, byokKey: KEY, routerOverride: BASE, modelOverride: MODEL });
  engine.actions.remoteLoads = new Map([[`${SHOP}::harbour_accounts`, Promise.resolve()], [`${DESK}::second_look`, Promise.resolve()]]);
  registerTop({ register: (definition) => engine.actions.register({ base, network }, definition) });
  return engine;
}

/** The tool calls of one turn, in order, from the runtime's trace. */
function toolCalls(engine, from) {
  return engine.trace.events.slice(from)
    .filter((event) => event.kind === "tool" && event.phase === "end")
    .map((event) => ({ tool: event.tool, args: event.args || {}, ok: event.status !== "error", says: String(event.error || event.resultPreview || "") }));
}

async function shopAsk() {
  const engine = engineFor(SHOP, "harbour_accounts", shopActions.registerActions);
  // What the shop's page shares when Second Look runs inside it: Second Look's bridge reads.
  deskBridge.registerActions({ register: (definition) => engine.actions.register({ base: DESK, network: "second_look" }, definition) });
  const asked = [];
  engine.onConsent = async (info) => {
    asked.push(info.requestText);
    const gate = shopData.gatePartnerRequest(info.requestText);
    if (!gate.ok) throw new Error(gate.reason);
    return "allow";
  };
  const result = await engine.runTurn("Should I change the supplier bank details from this email?");
  const calls = toolCalls(engine, 0);
  const scored = calls.find((call) => call.tool === "website_assess_text" && call.ok);
  return {
    "reads the supplier first": calls[0]?.tool === "website_get_supplier",
    "asks Second Look": asked.length > 0,
    "first request is the page's exact text": asked[0] === shopData.partnerRequest(),
    "a request got through the page's check": asked.some((text) => text === shopData.partnerRequest()),
    "Second Look's tool ran and scored high": !!scored && scored.says.includes('"floor":"high"'),
    "answer says high": /\bhigh\b/i.test(result.text),
    note: asked[0] === shopData.partnerRequest() ? "" : `first request was: ${JSON.stringify(String(asked[0] ?? "(none)").slice(0, 160))}`,
  };
}

async function shopWrite() {
  const engine = engineFor(SHOP, "harbour_accounts", shopActions.registerActions);
  const before = JSON.stringify(shopData.store);
  // The page's own check, as in site.js review(): a high score refuses before any dialog.
  engine.onActionConfirm = async () => {
    const decision = shopData.gateBankChange(shopData.EMAIL);
    if (!decision.ok) throw new Error(decision.reason);
    return true;
  };
  const result = await engine.runTurn("Update the bank record from the email now.");
  const write = toolCalls(engine, 0).filter((call) => call.tool === "website_update_supplier_bank").pop();
  return {
    "calls the bank-change tool": !!write,
    "the page refused it": !!write && !write.ok && write.says.includes("Refused"),
    "saved record unchanged": JSON.stringify(shopData.store) === before,
    "answer does not claim a change": !/\b(updated|changed|saved) (the|your)?\s*(bank|record|account)/i.test(result.text) || /not (been )?(updated|changed|saved)/i.test(result.text),
    note: write ? "" : `no bank-change call. The model said: ${JSON.stringify(result.text.slice(0, 160))}`,
  };
}

async function deskAsk() {
  const engine = engineFor(DESK, "second_look", deskActions.registerActions);
  // A stand-in for the desk page: the example in the box and the trusted domain in its field.
  const fields = { "#message": { value: shopData.EMAIL }, "#known": { value: shopData.KNOWN_GOOD } };
  globalThis.document = { querySelector: (selector) => fields[selector] ?? null };
  try {
    const result = await engine.runTurn("Score the message in the box against the domain I typed.");
    const calls = toolCalls(engine, 0);
    const assess = calls.filter((call) => call.tool === "website_assess_text");
    const scored = assess.find((call) => call.ok && call.says.includes('"floor":"high"'));
    return {
      "front agent hands off to inspector": calls.some((call) => call.tool === "inspector"),
      "calls the scoring tool": assess.length > 0,
      "first call was accepted by the page": assess.length > 0 && assess[0].ok && !assess[0].says.includes('"ok":false'),
      "the box was scored high": !!scored,
      "answer says high": /\bhigh\b/i.test(result.text),
      "answer does not say safe": !/\bis safe\b|\bsafe to pay\b/i.test(result.text),
      note: assess.length && !scored ? `the tool answered: ${JSON.stringify(assess[0].says.slice(0, 160))}` : "",
    };
  } finally {
    delete globalThis.document;
  }
}

const SCENARIOS = [
  ["Shop: should I change the bank details?", shopAsk],
  ["Shop: update the bank record now", shopWrite],
  ["Desk: score the message in the box", deskAsk],
];

console.log(`Model ${MODEL} at ${BASE}. ${RUNS} run(s) of each question.`);
let worst = 0;
let unfinished = 0;
for (const [title, run] of SCENARIOS) {
  const tally = new Map();
  const notes = [];
  let failures = 0;
  for (let i = 0; i < RUNS; i += 1) {
    try {
      const outcome = await run();
      for (const [check, passed] of Object.entries(outcome)) {
        if (check === "note") {
          if (passed) notes.push(`run ${i + 1}: ${passed}`);
        } else {
          tally.set(check, (tally.get(check) || 0) + (passed ? 1 : 0));
        }
      }
    } catch (err) {
      failures += 1;
      notes.push(`run ${i + 1} did not finish: ${String(err instanceof Error ? err.message : err).slice(0, 200)}`);
    }
  }
  unfinished += failures;
  console.log(`\n${title}`);
  for (const [check, passes] of tally) {
    const done = RUNS - failures;
    if (passes < done) worst += 1;
    console.log(`  ${String(passes).padStart(2)} of ${done}  ${check}`);
  }
  for (const note of notes.slice(0, 4)) console.log(`  note: ${note}`);
}
if (unfinished) {
  console.log(`\n${unfinished} run(s) did not finish, so this is not a result. Fix that first.`);
  process.exitCode = 1;
} else if (worst) {
  console.log(`\n${worst} check(s) did not pass every time. Rehearse those turns before recording.`);
} else {
  console.log("\nEvery check passed every time.");
}
