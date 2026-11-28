// Page actions. The runtime loads this module from agent-manifest.json.
// The known-good domain is the field on the page. A model argument cannot replace it.

import { assessFromPage } from "./signals/actions-core.js";

const TEXT = {
  type: "string",
  minLength: 1,
  maxLength: 20000,
  description: "The message the visitor pasted.",
};

class SiteActions {
  /**
   * @param {{ register: (definition: object) => void }} actions
   */
  static registerActions(actions) {
    actions.register(SiteActions.assessTextAction());
    actions.register(SiteActions.pathwaysAction());
  }

  static assessTextAction() {
    return {
      name: "assess_text",
      description: "Score the pasted message with this site's rules. Uses the domain in the page field, never a domain from the message or from you. Returns floor, signals and steps. Call before saying anything about risk.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: { text: TEXT },
      },
      execute: SiteActions.assessText,
    };
  }

  /**
   * @param {{ text: string }} args
   */
  static assessText(args) {
    return assessFromPage(args.text);
  }

  static pathwaysAction() {
    return {
      name: "reporting_pathways",
      description: "Next steps for this text from a fresh score. There is no floor argument. Call after assess_text, with the same text.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: { text: TEXT },
      },
      execute: SiteActions.pathways,
    };
  }

  /**
   * @param {{ text: string }} args
   */
  static pathways(args) {
    const scored = assessFromPage(args.text);
    if (!scored.ok) return scored;
    return { ok: true, floor: scored.floor, steps: scored.steps };
  }
}

export const registerActions = SiteActions.registerActions;
