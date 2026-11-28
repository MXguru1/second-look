// Reads this site shares with other agent sites. The bridge frame has no page.
// The caller must score the same text again with its own known-good domain.

import { assessFromCaller } from "../signals/actions-core.js";

const TEXT = {
  type: "string",
  minLength: 1,
  maxLength: 20000,
  description: "The message to score. Do not include a password or a card number.",
};

const DOMAIN = {
  type: "string",
  minLength: 1,
  maxLength: 253,
  description: "The caller's own known-good domain, not a domain copied from the message.",
};

class BridgeActions {
  static EVERY_SITE = ["*"];

  /**
   * @param {{ register: (definition: object) => void }} actions
   */
  static registerActions(actions) {
    actions.register(BridgeActions.assessTextAction());
    actions.register(BridgeActions.pathwaysAction());
  }

  static assessTextAction() {
    return {
      name: "assess_text",
      description: "Score text against knownGoodDomain. Returns floor, signals and steps. The caller must score the same text again with its own domain and use that score, not this one, before paying.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text", "knownGoodDomain"],
        properties: { text: TEXT, knownGoodDomain: DOMAIN },
      },
      execute: BridgeActions.assessText,
    };
  }

  /**
   * @param {{ text: string, knownGoodDomain: string }} args
   */
  static assessText(args) {
    return assessFromCaller(args.text, args.knownGoodDomain);
  }

  static pathwaysAction() {
    return {
      name: "reporting_pathways",
      description: "Next steps from a fresh score of this text. There is no floor argument. The caller still recomputes before paying.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text", "knownGoodDomain"],
        properties: { text: TEXT, knownGoodDomain: DOMAIN },
      },
      execute: BridgeActions.pathways,
    };
  }

  /**
   * @param {{ text: string, knownGoodDomain: string }} args
   */
  static pathways(args) {
    const scored = assessFromCaller(args.text, args.knownGoodDomain);
    if (!scored.ok) return scored;
    return { ok: true, floor: scored.floor, steps: scored.steps };
  }
}

export const registerActions = BridgeActions.registerActions;
