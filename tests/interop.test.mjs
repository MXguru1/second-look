import assert from "node:assert/strict";
import test from "node:test";
import { AgentNetwork, validateNetwork } from "../sites/second-look/runtime/kernel.js";
import { RemoteRegistry } from "../sites/second-look/runtime/remote.js";
import { consumeAgentBudget } from "../sites/second-look/runtime/runner.js";
import { Engine } from "../sites/second-look/runtime/engine.js";
import invalidNetwork from "../sites/second-look/fixtures/invalid.network.json" with { type: "json" };

test("an invalid network is rejected by the runtime", () => {
  const network = new AgentNetwork(invalidNetwork, "invalid_demo");
  const result = validateNetwork(network);
  assert.ok(result.errors.some((error) => error.includes("not_an_agent")));
});

test("a composition cycle is a visible error", () => {
  const registry = new RemoteRegistry();
  assert.throws(
    () => registry.checkCycle(
      ["http://localhost:8081::clerk", "http://127.0.0.1:8080::desk"],
      "http://localhost:8081",
      "clerk",
    ),
    /composition cycle detected/,
  );
});

test("the 24th extra agent call is over budget", () => {
  const reason = consumeAgentBudget({
    agentCalls: 24,
    maxAgentCalls: 24,
    deadline: Date.now() + 90_000,
  });
  assert.match(reason, /per-query limit of 24 agent invocations/);
});

test("a closed policy refuses an origin that is not allowed", () => {
  const engine = new Engine({ originUrl: "http://localhost:8081" });
  engine.top = {
    manifest: {
      networks: [{ name: "harbour_accounts" }],
      allowed_peers: ["http://127.0.0.1:8080"],
      peer_policy: { mode: "closed" },
    },
  };
  assert.throws(
    () => engine._assertAllowedPeer("http://evil.example/other_network"),
    /evil\.example is not in harbour_accounts's allowed_peers/,
  );
});

test("a wrong network name at an allowed origin is refused, and no other network runs", async () => {
  const { readFile } = await import("node:fs/promises");
  const manifest = await readFile(new URL("../sites/second-look/agent-manifest.json", import.meta.url), "utf8");
  const engine = new Engine({ originUrl: "http://localhost:8081" });
  engine.top = {
    base: "http://localhost:8081",
    manifest: {
      networks: [{ name: "harbour_accounts" }],
      allowed_peers: ["http://127.0.0.1:8080"],
      peer_policy: { mode: "closed" },
    },
  };
  const realFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(String(url));
    return new Response(manifest, { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    await assert.rejects(
      engine.resolveRemote("http://127.0.0.1:8080/not_second_look", ["http://localhost:8081::harbour_accounts"], null),
      /No published network named 'not_second_look'/,
    );
    // Only the manifest was read. No network file was fetched under another name.
    assert.deepEqual(asked, ["http://127.0.0.1:8080/agent-manifest.json"]);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a site action that throws is reported as unknown and is not run again", async () => {
  const { ActionRegistry } = await import("../sites/second-look/runtime/actions.js");
  const registry = new ActionRegistry();
  let runs = 0;
  const ref = registry.register({ base: "http://localhost:8081", network: "harbour_accounts" }, {
    name: "save_thing",
    description: "A write that fails part way.",
    effect: "irreversible",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: () => {
      runs += 1;
      throw new Error("connection lost");
    },
  });
  const plan = registry.prepare({ kind: "action", action: ref, arguments: {} });
  const receipts = await registry.execute(plan, async () => true, "test");
  assert.equal(receipts[0].status, "unknown");
  assert.equal(runs, 1);
  // A declined confirmation runs nothing.
  assert.equal(await registry.execute(plan, async () => false, "test"), null);
  assert.equal(runs, 1);
});

test("an irreversible action is not a tool when the page has no confirmation dialog", async () => {
  const { websiteToolRefusal } = await import("../sites/second-look/runtime/runner.js");
  const manifest = { actions: { agentTools: ["update_supplier_bank"] } };
  const action = { name: "update_supplier_bank", availability: "local-only", effect: "irreversible" };
  assert.match(websiteToolRefusal({ manifest, isTop: true }, action), /no confirmation dialog/);
  assert.equal(websiteToolRefusal({ manifest, isTop: true, confirmWebsiteActions: async () => true }, action), "");
  // A partner network never gets a page's own action.
  assert.match(websiteToolRefusal({ manifest, isTop: false, confirmWebsiteActions: async () => true }, action), /only actions its bridge shares/);
});
