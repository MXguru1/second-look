// Page actions. The runtime loads this module from agent-manifest.json.
// The known-good domain is the field on the page. A model argument cannot replace it.
// The message is the box on the page. A model's text is compared with it, never scored.

import { assessFromPage } from "./signals/actions-core.js";

const TEXT = {
  type: "string",
  maxLength: 20000,
  description: "Leave this out: the page reads the box. If you pass it, it must be the message in the box, word for word.",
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
      description: "Score the message in the box on this page with this site's rules. Call it with no text: the page reads the box. If you do pass text and it is not the message in the box, the page refuses and scores nothing. Uses the domain in the page field, never a domain from the message or from you. Returns floor, signals and steps. Call before saying anything about risk.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { text: TEXT },
      },
      execute: SiteActions.assessText,
    };
  }

  /**
   * @param {{ text?: string }} args
   */
  static assessText(args) {
    return SiteActions.scoreBox(args);
  }

  static pathwaysAction() {
    return {
      name: "reporting_pathways",
      description: "Next steps from a fresh score of the message in the box on this page. Call it with no text, after assess_text. There is no floor argument. If you do pass text and it is not the message in the box, the page refuses.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { text: TEXT },
      },
      execute: SiteActions.pathways,
    };
  }

  /**
   * @param {{ text?: string }} args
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
   * Score the message in the box, as the form does. A model that passes no text gets the
   * box scored. A model that passes text has it compared with the box and nothing more,
   * so a model cannot leave out or change what is scored.
   * @param {{ text?: string }} args
   */
  static scoreBox(args) {
    const message = SiteActions.messageFromPage();
    if (message === null) {
      return { ok: false, reason: "Refused. Nothing was scored. This page has no message box to read." };
    }
    if (message.trim() === "") {
      return { ok: false, reason: "Refused. Nothing was scored. The message box on this page is empty. Paste the message there first." };
    }
    const text = args && typeof args.text === "string" ? SiteActions.oneLine(args.text) : "";
    if (text !== "" && text !== SiteActions.oneLine(message)) {
      return { ok: false, reason: "Refused. Nothing was scored. That text is not the message in the box on this page. Put that message in the box, or ask for the box to be scored as it is." };
    }
    return assessFromPage(message);
  }
}

export const registerActions = SiteActions.registerActions;
