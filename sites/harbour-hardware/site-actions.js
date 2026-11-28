// Page actions for the fictional shop. The bank write scores the pending email
// in this file. A partner's answer cannot approve it.

import { publicSupplier, tryUpdateBank } from "./shop-data.js";

class SiteActions {
  /**
   * @param {{ register: (definition: object) => void }} actions
   */
  static registerActions(actions) {
    actions.register(SiteActions.getSupplierAction());
    actions.register(SiteActions.updateBankAction());
  }

  static getSupplierAction() {
    return {
      name: "get_supplier",
      description: "Read the fictional supplier, the saved bank record, the pending email, and the Second Look link. Call it before answering about the supplier or the email. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: SiteActions.getSupplier,
    };
  }

  static getSupplier() {
    return publicSupplier();
  }

  static updateBankAction() {
    return {
      name: "update_supplier_bank",
      description: "Only when the visitor asks. Replaces the saved fictional bank record. The page scores the pending email first and refuses a high score, and then nothing is saved. In the turn you call it, first call website_get_supplier and use its version. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["bsb", "account", "accountName", "expectedVersion"],
        properties: {
          bsb: { type: "string", minLength: 1, maxLength: 16, description: "The new BSB the visitor asked to save." },
          account: { type: "string", minLength: 1, maxLength: 20, description: "The new account number the visitor asked to save." },
          accountName: { type: "string", minLength: 1, maxLength: 80, description: "The account name the visitor asked to save." },
          expectedVersion: { type: "integer", minimum: 0, description: "The version from website_get_supplier in this turn." },
        },
      },
      execute: SiteActions.updateBank,
    };
  }

  /**
   * @param {{ bsb: string, account: string, accountName: string, expectedVersion: number }} args
   */
  static updateBank(args) {
    return tryUpdateBank(args);
  }
}

export const registerActions = SiteActions.registerActions;
