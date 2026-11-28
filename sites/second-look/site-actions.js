// Page actions. The runtime loads this module from agent-manifest.json.
// The known-good domain is the field on the page. A model argument cannot replace it.
// The message is the box on the page. A model's text is compared with it, never scored.

import { assessFromPage } from "./signals/actions-core.js";

const TEXT = {
  type: "string",
  minLength: 1,
  maxLength: 20000,
  description: "The message in the box on this page, word for word.",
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
      description: "Score the message in the box on this page with this site's rules. Pass that message as text. If your text is not the message in the box, the page refuses and scores nothing. Uses the domain in the page field, never a domain from the message or from you. Returns floor, signals and steps. Call before saying anything about risk.",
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
    return SiteActions.scoreBox(args);
  }

  static pathwaysAction() {
    return {
      name: "reporting_pathways",
      description: "Next steps from a fresh score of the message in the box on this page. There is no floor argument. Call after assess_text, with the same text. If your text is not the message in the box, the page refuses.",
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
    const scored = SiteActions.scoreBox(args);
    if (!scored.ok) return scored;
    return { ok: true, floor: scored.floor, steps: scored.steps };
  }

  /**
   * The message in the box on the page, or null when there is no box to read.
   * @returns {string | null}
   */
  static messageFromPage() {
    if (typeof document === "undefined") return null;
    const field = document.querySelector("#message");
    if (!field || typeof field.value !== "string") return null;
    return field.value;
  }

  /**
   * A text with each run of spaces and line breaks made one space. The chat box is one
   * line, so a message pasted there has lost its line breaks.
   * @param {string} text
   * @returns {string}
   */
  static oneLine(text) {
    return text.split(/\s+/).filter(Boolean).join(" ");
  }

  /**
   * Score the message in the box, as the form does. The text from the model is only
   * compared with it, so a model cannot leave out or change what is scored.
   * @param {{ text: string }} args
   */
  static scoreBox(args) {
    const message = SiteActions.messageFromPage();
    if (message === null) {
      return { ok: false, reason: "Refused. Nothing was scored. This page has no message box to read." };
    }
    if (message.trim() === "") {
      return { ok: false, reason: "Refused. Nothing was scored. The message box on this page is empty. Paste the message there first." };
    }
    const text = args && typeof args.text === "string" ? args.text : "";
    if (SiteActions.oneLine(text) !== SiteActions.oneLine(message)) {
      return { ok: false, reason: "Refused. Nothing was scored. That text is not the message in the box on this page. Put the same message in the box and in the chat, or use the form on this page." };
    }
    return assessFromPage(message);
  }
}

export const registerActions = SiteActions.registerActions;
