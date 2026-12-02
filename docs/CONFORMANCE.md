# Section 6 checks

The specification is MVP Profile 0.3 at `90d561d`. Its section 6 lists seven interoperability checks, and that text is the same at the challenge pin `fd872b9`. This page says where each check lives in this repo and how to see it.

The public addresses are the desk at `https://sovereign-second-look.netlify.app/` and the shop at `https://harbour-hardware-shop.netlify.app/`. The log is the runtime's own: press **⚙ Developer** in the assistant to open it, and click a row to see its details.

| # | The check | Where it is | How to see it |
|---|---|---|---|
| 1 | Publish a two-agent network and a manifest from an HTTPS host. | `sites/second-look/second_look.hocon` has two agents, `desk` and `inspector`. It is built to `second_look.network.json`, beside `agent-manifest.json` and `links.json`. | `python3 launcher.py build` rebuilds both networks from the HOCON, stops on a builder error, and then runs the tests. |
| 2 | Run on the published default router and model. Show the visitor's own key if that is offered. | `llm_router` in each `agent-manifest.json` is `http://127.0.0.1:11434/v1`. The model, `qwen2.5:7b`, is in the HOCON. | With that model running locally, open the desk, type `local` as the key in AI model settings, and ask a question. The same panel takes another provider's address, model and key. |
| 3 | Call an internal agent and one grounded capability. | `desk` hands the request to `inspector`. `inspector` calls the site action `assess_text` in `sites/second-look/site-actions.js`, which scores the box with the signal library. | On the desk, press **Show me an example**. The website line fills with `harbourtimber.com.au`. Open **Want someone to talk this through?**, then ask "Score the message in the box." The log shows the `desk` agent, the `inspector` agent and the `website_assess_text` call with its result. |
| 4 | After approval, load an exact named network from a second origin and run it in the caller's browser. | The shop's HOCON names `second_look` at the desk's address. The shop checks the request in `sites/harbour-hardware/site.js` before the card. `resolveRemote` in `runtime/engine.js` runs only the network with that exact name. | On the shop, ask "Should I change the supplier bank details from this email?" A card asks first. After **Allow**, the log shows a FETCH row for the desk's manifest and network, then a REMOTE CALL row, and the desk's two agents run in the shop's page. |
| 5 | With a visitor's key active, the second site never receives it and cannot change the router. | `selectPeerRouter` in `runtime/engine.js` gives the peer the caller's router. The key is attached only to requests to that router. | Every LLM row in the log names the same router, for both sites' agents, with "key: local BYOK (not shown)". In the browser's network panel, the requests to the desk's address are GETs for static files, with no `Authorization` header. |
| 6 | Private context is absent at the peer unless a named field is allowed. | Neither HOCON has an allow rule. The runtime attaches a demo private field, `backend_token`, to each chat turn (`runtime/ui.js`). | Open the REMOTE CALL row from check 4. Its request payload shows `sly_data` as `{}`: nothing was passed on. |
| 7 | Stop an invalid network, a composition cycle, an over-budget request and a denied origin, with visible errors. | `sites/second-look/interop.html` and `interop.js`. | Open `interop.html` on the desk and press the four buttons. The invalid network is a fixture that the runtime rejects. The other three call the runtime's own checks with prepared input. |

## Limits

- Both sites are on HTTPS under two host names. Check 1 can be read at the public desk's `agent-manifest.json` and `second_look.network.json`.
- A hosted page can reach a visitor's local model only when the visitor's browser and model server both allow that page. Otherwise the visitor uses their own key in AI model settings.
- The form on the desk needs no model and no key. The seven checks above are about the assistant and the network, not about that form.
- The desk says the check does not send the message. Opening the helper does send the chat to the model in its settings. Those are different, and the helper stays closed until the visitor opens it.
