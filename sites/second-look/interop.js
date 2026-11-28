import { AgentNetwork, validateNetwork } from "./runtime/kernel.js";
import { RemoteRegistry } from "./runtime/remote.js";
import { consumeAgentBudget } from "./runtime/runner.js";
import { Engine } from "./runtime/engine.js";
import invalidNetwork from "./fixtures/invalid.network.json" with { type: "json" };

const out = document.querySelector("#out");

function show(title, text) {
  const block = document.createElement("section");
  const heading = document.createElement("h2");
  heading.textContent = title;
  const body = document.createElement("pre");
  body.textContent = text;
  block.append(heading, body);
  out.replaceChildren(block);
}

function failClosed(title, err) {
  const detail = err instanceof Error ? err.message : "unknown error";
  show(title, detail);
  console.error(title, detail);
}

document.querySelector("#invalid").addEventListener("click", () => {
  try {
    const network = new AgentNetwork(invalidNetwork, "invalid_demo");
    const result = validateNetwork(network);
    if (result.errors.length === 0) {
      show("Invalid network", "The runtime accepted this network. That is a failure of the check.");
      return;
    }
    show("Invalid network", result.errors.join("\n"));
  } catch (err) {
    failClosed("Invalid network", err);
  }
});

document.querySelector("#cycle").addEventListener("click", () => {
  try {
    const registry = new RemoteRegistry();
    const chain = [
      "http://localhost:8081::clerk",
      "http://127.0.0.1:8080::desk",
    ];
    registry.checkCycle(chain, "http://localhost:8081", "clerk");
    show("Composition cycle", "The runtime did not stop the cycle. That is a failure of the check.");
  } catch (err) {
    failClosed("Composition cycle", err);
  }
});

document.querySelector("#budget").addEventListener("click", () => {
  try {
    const reason = consumeAgentBudget({
      agentCalls: 24,
      maxAgentCalls: 24,
      deadline: Date.now() + 90_000,
    });
    if (!reason) {
      show("Over budget", "The runtime allowed another agent call. That is a failure of the check.");
      return;
    }
    show("Over budget", `Skipped clerk: ${reason}. Continue with available results and do not retry it.`);
  } catch (err) {
    failClosed("Over budget", err);
  }
});

document.querySelector("#denied").addEventListener("click", () => {
  try {
    const engine = new Engine({ originUrl: "http://localhost:8081" });
    engine.top = {
      manifest: {
        networks: [{ name: "harbour_accounts" }],
        allowed_peers: ["http://127.0.0.1:8080"],
        peer_policy: { mode: "closed" },
      },
    };
    engine._assertAllowedPeer("http://evil.example/other_network");
    show("Denied origin", "The runtime allowed the origin. That is a failure of the check.");
  } catch (err) {
    failClosed("Denied origin", err);
  }
});
