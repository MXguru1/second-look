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
