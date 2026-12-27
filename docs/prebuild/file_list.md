# File list: Second Look

**Errata, 28 Nov 2026, against commit `607f679`.** This is the pre-build file list, kept as written. The tree differs from it in these places:

- **Router.** Both `agent-manifest.json` files publish a loopback Ollama router, `http://127.0.0.1:11434/v1`, not Otari. So `connect-src` in both `_headers` files also lists loopback addresses.
- **Tooling.** There is no `package.json`, no `package-lock.json`, no `tsconfig.json` and no `.github/workflows/ci.yml`. So there is no `npm ci`, no `tsc` and no CI. `launcher.py lint` is `node --check`. `launcher.py doctor` only checks that `docs/runtime.sha256` exists. `launcher.py ipcheck` always exits non-zero: with a denylist present it says the folder is not a git checkout, which is wrong, and it scans nothing.
- **Bind address.** `launcher.py` line 18 binds the local servers to `0.0.0.0`, which is every interface. `scripts/serve_site.mjs` on its own defaults to `127.0.0.1`. Open the sites as `127.0.0.1:8080` and `localhost:8081`.
- **Listed here and not in the tree at this commit.** `.env.example`, `ipcheck.denylist.example`, `docs/DEPENDENCIES.md`, `docs/DEMO_SCRIPT.md`, `docs/DEVPOST.md`, `sites/second-look/developer.html`, `sites/second-look/data/pathways.json`, `sites/harbour-hardware/fixtures/email.js`, a `tests/` folder inside each site, and `tests/skeleton.test.mjs`, `tests/phrases.test.mjs`, `tests/injection.test.mjs` and `tests/limits.test.mjs`. The pathway text is in `signals/pathways.js`. The email fixture is in `sites/harbour-hardware/shop-data.js`. The tests are the six files in `tests/`.

---

**Status:** pre-build. Anything not on this list needs approval before it is added.
**Repo:** a new public repository, not the Grok app-builder shell. These three documents are the review copy. They move into that repository on the first "fire it".
**Generated** means a script writes it and a human does not edit it. **Hand** means we write it. **Vendored** means copied from `cognizant-ai-labs/agentic-web` at `90d561d6185d3b5625f9d8055da4d259074af745` and not modified.

Two sites, one repo, so one review and one CI. Two Cloudflare Pages projects publish the two site directories as two origins.

---

## Root

| File | Kind | Purpose |
|---|---|---|
| `README.md` | Hand | What it is, how to run `launcher.py`, both network URLs, spec hashes (`fd872b9221ae` for the pinned 0.2 text, `90d561d` for the build), licence, IP note, "built by Sovereign Hive Security (pre-launch)", no pricing language. |
| `LICENSE` | Hand | Apache-2.0. |
| `NOTICE` | Hand | Runtime from agentic-web `90d561d` / nsdeploy `53a787c`, Apache-2.0. Unicode confusables derivative, Unicode licence. |
| `launcher.py` | Hand | The only operational entry point. Subcommands below. |
| `.gitignore` | Hand | `.env*`, `*.pem`, `*.key`, `.mcp.json`, `ipcheck.denylist`, `vault/`, `node_modules/`, OS junk. |
| `.env.example` | Hand | Names only: `OLLAMA_BASE_URL`. |
| `package.json` | Hand | Private package. One devDependency: `typescript` pinned, used only for `checkJs`. No runtime dependencies. |
| `package-lock.json` | Generated | Lockfile for that one devDependency. |
| `tsconfig.json` | Hand | `strict`, `checkJs`, `noEmit`, includes `signals/` and `tests/`. No `any`. |
| `ipcheck.denylist.example` | Hand | Comments explaining the file. No proprietary identifiers. The real `ipcheck.denylist` is local and gitignored, supplied by Duayne. |
| `docs/DEPENDENCIES.md` | Hand | One line per dependency: typescript (dev, Apache-2.0, typecheck only). Unicode data is not an npm package; it is cited here too. |

`launcher.py` subcommands. Each prints what it is doing, checks prerequisites, and exits non-zero with a clear message.

| Subcommand | What it does |
|---|---|
| `setup` | Checks Node 22+. Runs `npm ci`. Does not touch Ollama. |
| `dev` | Serves the Second Look site with the skill's `serve_site.mjs` on `127.0.0.1:8080`. |
| `serve2` | Second Look on `127.0.0.1:8080`, Harbour Hardware on `localhost:8081`, different host names so the loopback key cookie does not cross. Prints both URLs. |
| `test` | Signal tests, both sites' node tests, then a diagnostics summary (typecheck, tests, failures). |
| `lint` | `tsc --noEmit --strict` and a small source scan (no `fetch` in the library or bridge, no empty `catch`, no `TODO` in shipped files). |
| `build` | `build_network.mjs` for both networks, then `lint` and `test`. Prints the summary. |
| `doctor` | Node version, Ollama base URL set or unset (never the value of a secret; this one is not a secret), both site manifests present, runtime hash matches `docs/runtime.sha256`. |
| `ipcheck` | If `ipcheck.denylist` exists, grep staged files for its entries and exit non-zero on a hit. If it is missing, exit non-zero and say so. Never prints a matched secret beyond the denylist line that hit. |
| `package` | Writes `dist/` as two folders ready to upload. Does not upload. |
| `deploy` | Refuses unless the environment variable `SECOND_LOOK_FIRE` is set to `fire it`. Even then it only prints the Cloudflare Pages steps and the two project names. It does not call an API that can bill, and it does not run unless that variable is set. The actual upload stays a command Duayne runs after he has read the printed diff. |

No `deploy` that holds a Cloudflare token. Adding a token-based upload later needs a new approval, because it is a credential.

---

## `docs/`

| File | Kind | Purpose |
|---|---|---|
| `docs/prebuild/understanding.md` | Hand | This review. Already written. |
| `docs/prebuild/threat_model.md` | Hand | This review. Already written. |
| `docs/prebuild/file_list.md` | Hand | This file. |
| `docs/runtime.sha256` | Generated | Digest of the vendored `runtime/` tree, recorded when it is copied. |
| `docs/DEMO_SCRIPT.md` | Hand | The under-2:00 script from the brief, updated for two agents and the local floor recompute. Duayne narrates. No AI voice, no music, no trademarks. |
| `docs/DEVPOST.md` | Hand | Draft description, community-tool paragraph, spec hashes. Not submitted by the launcher. |
| `docs/SIGNALS.md` | Hand | The floor table: each rule, its weight, the sentence the UI may show. This is the specification of the detector. Public, readable, no private formula. |

---

## `signals/` (hand, plain ESM, the community library)

Imported by both sites. No build step. No network.

| File | Purpose |
|---|---|
| `signals/assess.js` | `assess(text, options)` returns `{floor, signals, steps}`. Floor is the max of fired weights. Options include `knownGoodDomains` and `maxChars`. |
| `signals/urls.js` | Extract URLs and host-like tokens from text. Does not fetch. |
| `signals/punycode.js` | RFC 3492 decode/encode. |
| `signals/skeleton.js` | UTS #39 skeleton over the generated map, then Levenshtein against the supplied domains. |
| `signals/confusables.map.js` | Generated once from Unicode `confusables.txt` 18.0.0 and then hand-reviewed. Header cites the Unicode copyright. |
| `signals/phrases.js` | Bank-detail change, urgency, authority, gift-card, secrecy. Explicit string tables. |
| `signals/pathways.js` | Loads the static reporting JSON and picks lines from the floor. |
| `signals/floor.js` | The weight table. Pure. |

`scripts/build_confusables.mjs` (hand) reads a local `confusables.txt` that is gitignored after generation, writes `signals/confusables.map.js`, and is not part of `launcher build` once the map is committed. Re-running it is a deliberate refresh, noted in `docs/SIGNALS.md`.

---

## `sites/second-look/` (the desk)

| File | Kind | Purpose |
|---|---|---|
| `index.html` | Hand | Paste box, known-good domain field, verdict, next steps, assistant mount, link to the developer page and the interop page. |
| `styles.css` | Hand | Calm, large type, keyboard focus, traffic-light that is not colour-only (a word as well as a colour). |
| `page.js` | Hand | Assess button calls the library directly and renders the card. Clear button. No fetch. |
| `site.js` | Hand, from the skill template | Boots the runtime. Greeting. No irreversible dialogs, because this site has none. |
| `site-actions.js` | Hand | `assess_text` and `reporting_pathways`, both `read`, `local-only`. |
| `bridge/bridge-actions.js` | Hand | The same two reads, `availability: "bridge"`, `callerOrigins: ["*"]`. No `fetch`. |
| `data/pathways.json` | Hand | Australian pathways. URLs copied from the live Scamwatch page at build time and cited in a `_source` field. |
| `second_look.hocon` | Hand | Network `second_look`. Front agent `desk`. Specialist `inspector`. Empty `sly_data` allow lists. No partner tools. |
| `agent-manifest.json` | Hand | Network entry, Otari BYOK router, `publisher_funded: false`, `peer_policy.mode: "closed"`, `allowed_peers: []`, actions, brand "Second Look". |
| `links.json` | Hand | Empty link map. Present because the spec requires the file. |
| `second_look.network.json` | Generated | `build_network.mjs`. Do not edit. |
| `agent-mcp.json` | Generated | Discovery copy. Static site, MCP marked unavailable. |
| `.well-known/nsdeploy.json` | Generated | Optional discovery. |
| `.well-known/nsdeploy-agent.json` | Generated | Optional discovery. |
| `bridge/action-bridge.html` | Generated | Callers frame this. Do not edit. |
| `bridge/agent-manifest.json` | Generated | Names the bridge module. Do not edit. |
| `runtime/` | Vendored | Skill runtime, unmodified. |
| `tests/*.test.mjs` | Hand | Skill template tests filled in, plus T1, T13, T17, T19. |
| `developer.html` | Hand | How to add the network URL and the `allowed_peers` origin. States the 140-character card limit and that `"*"` reads see the message text. |
| `interop.html` | Hand | Four buttons, four fixtures, four visible errors (invalid, cycle, over-budget, denied origin). |
| `fixtures/` | Hand | The broken networks those buttons load. Not served as the live network. |
| `_headers` | Hand | CORS on the public JSON and well-known files. CSP for `runtime/sandbox-worker.js` as the skill specifies. Bridge path has no `X-Frame-Options` and no `frame-ancestors`. Page CSP allows the Otari and OpenRouter origins in `connect-src` only. |

---

## `sites/harbour-hardware/` (second origin, demonstration shop)

| File | Kind | Purpose |
|---|---|---|
| `index.html` | Hand | Labelled as a fictional shop. One supplier, one saved bank record, the email fixture, the assistant. |
| `styles.css` | Hand | Shop chrome, distinct from Second Look so the video can tell the origins apart. |
| `page.js` | Hand | Shows the current fictional bank record. Shows the full text about to be sent to Second Look. |
| `site.js` | Hand | Greeting, partner promise limited to a risk check, dialog copy for `update_supplier_bank`. |
| `site-actions.js` | Hand | `get_supplier` (`read`), `update_supplier_bank` (`irreversible`). The irreversible check imports `signals/assess.js` and refuses a high floor. |
| `bridge/bridge-actions.js` | Hand | Shares `get_supplier` only, `callerOrigins` listing the Second Look origin, `effect: "read"`. No bank write is shared. |
| `harbour_accounts.hocon` | Hand | Front agent `clerk`. One specialist is not required: the clerk calls the partner tool and the two website tools. **One agent on this site** is enough. The two-agent requirement is met by `second_look`, which is the network under test. |
| `agent-manifest.json` | Hand | Closed peer policy. `allowed_peers` contains only the Second Look origin. |
| `links.json` | Hand | Unused if the partner URL is written directly in `tools`. File still published. |
| `harbour_accounts.network.json` | Generated | Do not edit. |
| `agent-mcp.json`, `.well-known/*`, `bridge/action-bridge.html`, `bridge/agent-manifest.json` | Generated | Same as the other site. |
| `runtime/` | Vendored | A second unmodified copy, because each static site is self-contained. |
| `fixtures/email.js` | Hand | The fictional payment-redirect email and the lookalike domain. |
| `tests/*.test.mjs` | Hand | T2, T5, T12, consent decline sends nothing, partner log has no `Authorization`. |
| `_headers` | Hand | Same CORS and CSP pattern. `connect-src` and `frame-src` include the Second Look origin. |

Harbour does not publish a second LLM specialist. Adding one would spend another model call to wrap a single partner tool.

---

## `tests/` (repo root, the library)

| File | Kind | Purpose |
|---|---|---|
| `tests/assess.test.mjs` | Hand | Payment-redirect fixture is high. A benign invoice reminder with a matching domain is not high. |
| `tests/punycode.test.mjs` | Hand | Round-trip property, seeded, including `xn--` fixtures from RFC 3492. |
| `tests/skeleton.test.mjs` | Hand | Homoglyph against a supplied domain. Far domains do not match. |
| `tests/phrases.test.mjs` | Hand | Each phrase family fires. Appending urgency never lowers a floor. |
| `tests/injection.test.mjs` | Hand | T3 override phrases. |
| `tests/limits.test.mjs` | Hand | Oversize input, empty known-good domain. |
| `tests/source-scan.test.mjs` | Hand | T4, T7, T16, T19 source rules on our tree, excluding `runtime/`. |

No Playwright in MVP. The skill's DOM stand-in covers the action tests. One browser pass before the video is manual, by Duayne, with `launcher serve2` and his own key. A headless-Chrome harness is a later addition and is not on this list.

---

## `.github/workflows/ci.yml`

Hand. On pull request and on push to the default branch: `npm ci`, `launcher lint`, `launcher test`, `launcher build`. No deploy job. Free GitHub Actions. No secrets.

---

## Not in this list, on purpose

| Left out | Why |
|---|---|
| Four LLM agents | Rejected in `understanding.md` §6.4 unless you overrule it. |
| Coded-tool bundle, `class`, MCP server | Builder rejects `class`. No server to host MCP. |
| Publisher-funded proxy | Costs money and adds a secret. |
| A2A `agent-card.json`, npm publish, NANDA, PR to `agentic_websites.md` | Stretch, each a separate "fire it". |
| Patch Pulse, Upgrade Planner, OSV, KEV, EPSS | Other concept. |
| Gitleaks binary as a committed dependency | `ipcheck` covers the proprietary denylist. CI source-scan covers accidental key shapes. A gitleaks install can be added later if you want it; it is not required to approve this list. |
| `vault/` | Created only if we retire a file. Gitignored. Nothing starts there. |
| Any file under the Grok app-builder `src/` tree | Wrong product. See `understanding.md` assumption 9. |

---

## First implementation order, after approval

1. Vendor the runtime into both sites, record `docs/runtime.sha256`, `NOTICE`, `LICENSE`.
2. Signal library and its tests, until `launcher test` is green. No UI yet.
3. Second Look page and network, person mode, no key required for the card.
4. Harbour Hardware, consent, refused write, trace.
5. Interop page.
6. Copy pass, CSP, `_headers`, `launcher package`.
7. Stop. Show you the staged diff. Wait for "fire it" before any commit or deploy.
