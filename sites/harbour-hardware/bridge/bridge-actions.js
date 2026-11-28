// The only read this shop shares. The bank write is not shared.
// Callers are the Second Look origin, with its port. The bridge frame has no page.

import { publicSupplier } from "../shop-data.js";

class BridgeActions {
  static CALLERS = ["http://127.0.0.1:8080", "http://localhost:8080"];

  /**
   * @param {{ register: (definition: object) => void }} actions
   */
  static registerActions(actions) {
    actions.register(BridgeActions.getSupplierAction());
  }

  static getSupplierAction() {
    return {
      name: "get_supplier",
      description: "Read the fictional supplier, the saved bank record, the pending email, and the Second Look link. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: BridgeActions.getSupplier,
    };
  }

  static getSupplier() {
    return publicSupplier();
  }
}

export const registerActions = BridgeActions.registerActions;
