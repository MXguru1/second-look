# Understanding report: Second Look

**Errata, 28 Nov 2026, against commit `607f679`.** This is the pre-build plan, kept as written. The build differs from it in these places:

- **Router (§6.7, §7).** Both manifests publish a loopback Ollama router, `http://127.0.0.1:11434/v1`, with model `qwen2.5:7b`. Hosted Otari as the default was the plan here. It is not what is published.
- **Canary (§6.5, §7).** The canary is a constant in `sites/harbour-hardware/shop-data.js`. It is not a `sly_data` field, and it is never handed to the model: `publicSupplier()` does not include it. The test in `tests/harbour.test.mjs` compares constants. It does not read an outbound request.
- **Partner request (§6.5).** The shop does not rely on a card that shows 140 characters. `consent` in `sites/harbour-hardware/site.js` refuses, before any card and before any contact, unless the request is exactly `partnerRequest()`.
- **Desk tool (§6.3, §6.4).** On the desk page, `assess_text` and `reporting_pathways` score the message in the box, as the form does. Text from the model is only compared with the box. It is never scored.

---

**Status:** pre-build. No application code until Duayne approves this file, `threat_model.md` and `file_list.md`.
**Written:** 28 Nov 2026, Brisbane (research done 27 Nov 2026 20:10 UTC).
**Chosen concept:** Second Look. Patch Pulse stays the backup and is not designed here.
**Spec studied:** https://github.com/cognizant-ai-labs/agentic-web at `90d561d6185d3b5625f9d8055da4d259074af745` (commit time 2026-11-26 16:16:11 -0800, "Merge pull request #102"). Cloned read-only to a temp directory. Not vendored yet.

This packet does not open, quote or re-implement anything from Master Chief or other Sovereign Hive private trees.

---

## 1. Goal

Build **Second Look**, a public open agentic website for the Cognizant Open Agentic Web Challenge.

Two faces, both real (no mock mode):

1. **Person mode.** A visitor pastes a suspicious message, invoice or link as text. The page returns a plain-English verdict, the exact phrases and domains that fired, and what to do next, including Australian reporting pathways. It never fetches a pasted URL.
2. **Agent mode.** The site publishes a network named `second_look` that another agentic site can load, after a consent card, and run in the caller's browser. A second origin in this same project, **Harbour Hardware** (a clearly labelled demonstration shop), asks that network before it will change a supplier's bank details, then refuses the write when the deterministic floor is high.

The LLM may explain the result. It must not invent signals, and it must not be able to lower the risk below the floor the code computed.

Internal target: submit-ready Fri 8 Jan 2027. Deadline Tue 12 Jan 2027, 02:00 Brisbane. Sites stay up, free, through the end of judging.

Every commit, push, deploy, YouTube upload, Marketplace or Devpost click waits for Duayne to say "fire it".

---

## 2. Why Second Look, not Patch Pulse

Both briefs were attached. The Patch Pulse brief already says Second Look is the stronger Cognizant pick and that Patch Pulse is the backup. I followed that. Patch Pulse is not scoped in `file_list.md`. Switching later means a new pre-build packet: OSV browser CORS, the CISA KEV URL and the FIRST EPSS URL were not checked in this pass.

The public site list has grown past the eight trust checkers named in the brief. The closest neighbour is not a trust checker. It is [BEZEN Reader](https://bezen-reader.netlify.app/): another site's agent sends it a customer message, and it says what is bothering the customer, what the agent must not do, and whether a person must answer. [Recalled?](https://chen931222.github.io/recalled/) vets a human-world object (second-hand baby gear) against official notices. [Plainly](https://sainath998.github.io/plainly-agent/) explains bank letters and bills. [Shutdown Clerk](https://shutdown-clerk.pages.dev/) is the "am I affected by this breakage?" neighbour to Patch Pulse.

Second Look still has a lane those entries do not occupy, if we keep it narrow:

- The thing being checked is a **payment-redirect or pressure message**, not an agent, a site, a product recall or a customer's mood.
- The verdict has a **deterministic floor** computed from readable rules (lookalike domain against a domain the user typed, punycode, urgency, authority, bank-detail-change, gift-card). The model explains that floor. It does not set it.
- The agent-mode demo is a **refused write** on a second origin (do not change the supplier's bank details), not a prose warning alone.
- Next steps are **Australian reporting pathways** with cited official URLs, plus "phone a number you already have".

If the build drifts into "trust score for agents", it collides with Agent Customs, Agent Atlas, NandaSeal, ScopeGate, RungLab, FactGate and Rayo, which are already on the list. Do not drift.

---

## 3. Rules that constrain the build

Fetched 27 Nov 2026 from the live pages. The rules HTML is the authority. The overview is marketing and one line of it conflicts with the rules (see IP).

| Constraint | What it says | Source |
|---|---|---|
| Deadline | Submission Period: Wed 11 Nov 2026, 8:00 pm Pacific, through **Mon 11 Jan 2027, 8:00 am Pacific**. That is **Tue 12 Jan 2027, 02:00 Brisbane** (UTC+10, no daylight saving) and 16:00 UTC. The Devpost header shows the same instant as "Jan 11, 2027 @ 8:00am PST" and "January 11 at 11:00am EST". | [Rules §1](https://cognizant-agenticweb.devpost.com/rules) |
| Judging | Mon 11 Jan 2027, 10:00 am Pacific, through Mon 18 Jan 2027, 5:00 pm Pacific. Winners on or around Tue 19 Jan 2027, 8:00 am Pacific (about 20 Jan 2027, 02:00 Brisbane). Methods may include expert panels, peer review and/or automated AI-driven analysis. | Rules §1 and §6 |
| What to create | A working open agentic website, standard open web tech, conforming to the spec at github.com/cognizant-ai-labs/agentic-web **as of the start of the Submission Period**. | Rules, Project Requirements |
| Must be on the site | Public conforming `.json` describing the agent network; a runtime file that runs it in the browser; a UI for users or agents; an optional LLM/key UI. The network should interact with the website and optionally with, or be called by, other agentic websites. | Rules, Submission Requirements |
| Video | Under 2 minutes (judges need not watch past 2:00). Shows the project running in a browser. Entrant explains it, **not AI-generated**. Public on YouTube. No third-party trademarks, copyrighted music or other material unless licensed. | Rules, Submission Requirements; overview repeats the "not AI generated" line |
| Screenshots | One or more. | Rules |
| Text | A description of features and functionality. Extra community tools may be described and linked, and count under Potential Impact. | Rules |
| Otari | If used: the Otari account email, plus one or two sentences on a problem and an improvement. | Overview submission block, fetched the same day |
| Testing access | Free of charge and without restriction for the sponsor, administrator and judges until the Judging Period ends (Mon 18 Jan 2027, 5:00 pm Pacific). Keep both sites up through at least Tue 19 Jan 2027 Brisbane. | Rules, Testing |
| Stage 1 | Pass/fail: is it a conforming open agentic website? | Rules §6 |
| Stage 2 | Equally weighted: Technological Implementation, Design, Potential Impact, Quality of the Idea. Tie-break in that order, then a panel vote. | Rules §6 |
| Prizes | 1st USD 5,000 + USD 1,500 Otari credits. 2nd USD 3,000 + USD 750. 3rd USD 2,000 + USD 500. Employee prize: **USD 250 Otari credits only** (the brief did not state the amount). One prize per submission. Swag and social promotion on each. | Rules §8 |
| Eligibility | Individuals of the age of majority; teams; organisations that exist at entry. Employees of the sponsor, the partners and their affiliates can win only the employee prize, and a team that includes one is treated as an employee entrant. Excluded residences include Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea and other comprehensively OFAC-sanctioned places. **Australia is not on that list.** | Rules §3 |
| New work | New, or significantly updated during the period and explained. | Rules |
| IP, rules | Submissions remain the entrant's IP. Sponsor gets a non-exclusive judging licence. Sponsor and Devpost may promote the submission and use name, likeness, voice and image during the hackathon and for three years after. | Rules §7 |
| IP, overview | "Everything you build is open source." | [Overview](https://cognizant-agenticweb.devpost.com/) |
| Spec publication | Published HOCON, including agent instructions, is public by design. | Spec §1.1 |
| Open source in the entry | An entry may include open-source software if the entrant complies with those licences and builds something on top. | Rules, Intellectual Property (the originality section) |
| Ambiguity | Any ambiguity must be raised in writing before the deadline. The rules page's questions link decodes to **support@devpost.com**. The brief's `info@worldwideagenticweb.org` does **not** appear on the rules page. A Cognizant blog post lists media contact paul.jarratt@worldwideagenticweb.org. | Rules §14; [Cognizant post](https://www.cognizant.com/us/en/ai-lab/blog/open-agentic-web-challenge) |
| Financial support | A project developed with financial or preferential support from the sponsor or administrator is ineligible. Employee entrants may not use partner resources that are not available to everyone. Registrants can claim Otari credits offered to all entrants; that is fine. A private publisher-funded proxy paid for by Sovereign Hive is a different thing and is not planned. | Rules; README "Mozilla's Otari" |

**Conflict to respect:** the rules say the entrant keeps the IP. The overview says everything built is open source. The spec makes the network, including instructions, public anyway. Treat the whole project as public. Apache-2.0, matching the reference runtime. The IP firewall in the brief still applies: public does not mean proprietary Sovereign Hive material may be copied in.

**Entrant.** Sovereign Hive Security is Duayne Gregg's sole-trader business, not a registered company, and is not a partner employee. Prize payment and tax are Duayne's, not part of the build. No "buy", "pricing" or "available now" wording anywhere.

---

## 4. Spec pin (this was UNVERIFIED in spirit, and it matters)

The rules pin the spec **as of the start of the Submission Period** (11 Nov 2026, 8:00 pm Pacific = 12 Nov 2026, 04:00 UTC).

| Moment | Commit | Profile line |
|---|---|---|
| Last spec change before the period opened | `fd872b9221ae` (2026-11-10T15:50:31Z, "Update worldwide_agentic_web_mvp_spec.md") | **MVP Profile 0.2, 6 November 2026** |
| Current `main` | `90d561d6185d3b5625f9d8055da4d259074af745` | **MVP Profile 0.3, 18 November 2026** |

I diffed the two files. **Section 6 (the interoperability checks) is byte-identical.** The 0.3 diff is the version line, two typos ("MAYautomate", a duplicated "Result return:"), and two broken SharePoint links replaced with the public Neuro SAN HOCON reference and `docs/providers/providers.md`.

**Recommendation:** build against the skill and spec at `90d561d`, record both hashes in the README, and send a short written note (after "fire it") that 0.3 does not change §6 from the 0.2 text that was current when the period opened. Send it to support@devpost.com, which is the address the rules page itself gives. Do not guess `info@worldwideagenticweb.org`.

The runtime to copy is `skills/agentify-website/runtime/`, Apache-2.0. Its README says it is nsdeploy at commit `53a787c` (2026-11-11) plus the skill's edits. Copy it unchanged. Do not edit it to "fix" spec gaps; design around them and document them.

---

## 5. How the concept scores, after reading the spec and the skill

| Criterion | What actually earns it | What would waste it |
|---|---|---|
| Stage 1 | The §6 list in section 7 of this file, each one visible without a publisher-specific back door. | A single-page demo that cannot be loaded from a second origin. A network the skill's builder rejects. |
| Technological Implementation | Deterministic checks as site actions the runtime really offers; a two-agent network; a second origin that loads `second_look` by exact name after consent; a trace that shows the key and `sly_data` stayed home; the caller's write recomputes the floor in its own code. | Four model calls that restate the same scan. A coded-tool `class` the builder refuses. An LLM that is the only source of the risk label. |
| Design | One paste box, a traffic-light that comes from the code, highlighted phrases, a "what to do now" card, large type, keyboard access, the sentence "second opinion, not a guarantee". A short developer page: the two `links.json` lines and the consent behaviour. | A chat window as the only UI. A score with no quoted evidence. |
| Potential Impact | The open signal library and a network other sites can call. The audience is a bookkeeper or an agent about to change bank details. The 2025 figures below are the problem statement, cited. | A library that only the demo imports, or a network that returns prose a caller cannot rely on. |
| Quality of the Idea | The risk sits in the message the agent is about to obey. Existing entries mostly vet agents and sites. Say that plainly, and name BEZEN Reader so judges can see we know the neighbour. | "Another agent trust scanner." |

**Loss figures, now verified.** National Anti-Scam Centre, *Targeting scams* report on 2025 activity, combined data from Scamwatch, ReportCyber, AFCX, IDCARE and ASIC: **AUD 2.18 billion** total reported losses (up 7.8% on 2024) across 481,523 reports. **Payment redirection: AUD 166.8 million**, second by loss, up from AUD 152.6 million in 2024. Calendar year 2025, published 2026.

- https://www.nasc.gov.au/reports-and-publications/targeting-scams
- https://www.accc.gov.au/media-release/continued-action-critical-to-combat-fraud-as-annual-scam-losses-exceed-2-billion (30 March 2026)

Use those numbers. Do not invent a household or SMS split the report did not give us.

---

## 6. Architecture corrections (read this before approving the file list)

The brief's diagram is right about where the agents run: a peer network is fetched and **executed in the caller's browser**, on the caller's router, and the key is not sent to the peer (spec §3.2 and §4; `runtime/engine.js` `_compile` and `resolveRemote`). Several mechanisms in the brief do not match the skill we have to build with.

### 6.1 Do not use a coded-tool `class` for the signal engine

`skills/agentify-website/scripts/build_network.mjs` fails the build when an agent has `class` or `toolbox`:

> toolbox/class tools cannot run in a static browser bundle. Use a website action or an MCP URL.

The runtime still contains a coded-tool sandbox (`sandbox.js`, `sandbox-worker.js`, no network, optional SRI). Using it means either hand-writing a network the official builder rejects, or patching the builder. Both fight the skill and the "copy the runtime unchanged" rule. **Not in the proposed build.**

### 6.2 Site actions are the grounded capability. Bridge reads are how a peer gets them

From `references/site_actions.md` and `runtime/runner.js` `websiteToolRefusal`:

- Person mode, on the Second Look origin: actions registered as `local-only` and listed in `actions.agentTools` become `website_<name>` tools.
- When Harbour Hardware loads `second_look`, the peer agents do **not** receive Harbour's actions. They receive only Second Look actions whose bridge module sets `availability: "bridge"`, lists the caller origin or `"*"`, and whose names are in Second Look's `actions.agentTools`.
- A bridge **read** runs in a hidden iframe on the **Second Look origin**. A bridge write would open Second Look's own window. We will not share any write.
- `callerOrigins: "*"` is what lets a site we have never heard of call the check. That is the product. The brief's "any other agentic website" requires `"*"`.

**Residual, accepted if you approve this packet:** the message text is posted into that iframe so the published Second Look script can score it. A static host has no server to upload it to, but the iframe's JavaScript is not the coded-tool sandbox. It can `fetch`. A compromised or malicious future deploy of Second Look could exfiltrate a message that a caller chose to send. Mitigations are in the threat model: size cap, no cookies on the bridge, CSP on the bridge document as far as the host allows, and the UI saying the text will be processed by the published Second Look script. There is no stronger option inside the skill.

### 6.3 The model must not be the thing that refuses the bank change

The tool result the caller sees is the peer front agent's **answer text**, not a typed function return the page can trust (`linking.md`, "What comes back"). A model can omit the floor or soften it.

So:

- The paste-box verdict is rendered by **page code** from `assess_text`, not from the chat's prose. The assistant explains the same result.
- Harbour Hardware's `update_supplier_bank` action is `irreversible` (only that effect opens a confirm dialog; `read` and `write` run immediately, which the skill itself flags as a spec §3.1 gap). Its read-only check **recomputes the floor** by importing the same signal library, and returns `{ok: false}` when the floor is high, before any dialog and before any state change. The peer call is what the demo and other sites use. The shop does not trust the peer's prose with the write.

Sharing one library in both sites is allowed. It is the community tool named in Potential Impact. It is not a second, hidden policy engine.

### 6.4 Two agents, not four

`references/network_design.md`: start with one front agent; add a specialist only for separate knowledge, a separate system or a separate workflow; most small sites need one or two. Each extra agent is another model call the visitor pays for. The runtime also shows **every** `website_*` tool to **every** agent, so a specialist is not a security boundary. Instructions can say who should call what. They cannot hide a tool.

§6 only requires a **two-agent** network. Proposed network:

| Agent | Role | Pays for a model call? |
|---|---|---|
| `desk` | Front agent. Talks to the visitor or the caller. Must pass the message to `inspector` and must quote the floor. | Yes |
| `inspector` | Calls `website_assess_text` and `website_reporting_pathways`. Returns the floor, the signals and the next steps as short structured text. | Yes |

Pressure, lookalikes and reporting pathways are **code and static JSON**, not two more agents. A four-agent split is in the brief and is rejected here on cost and on the skill's own rule. Say if you want it anyway.

Instruction budget: the template's shared rules already consume most of a 5,000-character warning threshold, and the template test fails a model call whose system prompt plus tool schemas exceed 16,000 characters. Keep tool descriptions short. One read (`assess_text`) plus one read (`reporting_pathways`) plus the front agent's delegation is the whole tool surface.

### 6.5 What the peer request contains

The consent card shows the partner label, the host, and the **first 140 characters** of the request. The partner model receives the **entire** request. There is no runtime filter (`linking.md`).

Harbour's own page will show the full text it is about to send, above the runtime card, and will warn that the card itself is truncated. The request has to be the message: that is the check. It must not add a customer name, a real account number from the shop's books, or the BYOK key. The sample email in the demo is fictional.

`sly_data` is not forwarded on a partner call (`dispatchToolCall` sends the request text only). The shop still plants a canary field (a fixed fake ledger id, not a secret) and the trace panel shows it was not in the outbound request. HOCON allow-lists stay empty for the peer hop. Spec §5: deny by default; only named fields may pass. We name none.

### 6.6 Hosting

**Verified 27 Nov 2026:** `https://montbaga.github.io/agent-customs/agent-manifest.json` responds `access-control-allow-origin: *`. GitHub Pages does send that header on at least this current site. The brief's guess is true for that host today.

**Also verified:** Cloudflare Pages documents a `_headers` file, including `Access-Control-Allow-Origin: *` ([docs](https://developers.cloudflare.com/pages/configuration/headers/)).

**Recommendation:** two Cloudflare Pages projects on the free tier (`*.pages.dev`), one per origin, with `_headers` so we can set the sandbox-worker CSP the skill lists and a restrictive page CSP. GitHub Pages cannot set those response headers. Custom domains are unnecessary. No bill if we stay on the free tier. Deploy is a "fire it" step. Judges need HTTPS; both hosts provide it.

Local demo of two origins uses the skill's rule: one site on `127.0.0.1`, the other on `localhost`, different ports. Same host name would share the loopback BYOK cookie. `launcher.py serve2` does this. Production URLs replace the local ones in `allowed_peers`, `link_labels` and the partner tool before the deploy commit, and `check_partner.mjs` is run on the HTTPS URLs.

### 6.7 Inference cost

Default manifest router: the template's hosted Otari, `https://api.otari.ai/api/v1`, **BYOK**. `publisher_funded` stays false. No proxy, no key of ours in the repo, no bill to Sovereign Hive from strangers' traffic.

- Judges and visitors pay with their own key, or they use Connect with Otari / OpenRouter (the runtime already has both; sites need no app registration).
- Duayne's checks against Ollama at `http://127.0.0.1:11434/v1` are local and read-only. The launcher will not start, stop or reconfigure Ollama.
- Recording the video spends whatever key he uses for those few turns. Flag, not a blocker: a short Otari or OpenRouter session, his account, his spending limit. No publisher-funded default unless he later asks, and that would need a server plus a hard cap.

The skill's README says registrants can claim Otari credits. That is his account, not something this build turns on.

### 6.8 Reporting pathways (static JSON, cited)

Shipped as data, not as model memory:

| Situation | Pathway | URL checked |
|---|---|---|
| Money has moved or might | Contact the bank or card provider first and ask them to stop the transaction | https://www.scamwatch.gov.au/stop-check-protect/what-to-do-if-youve-been-scammed |
| Suspicious approach | Report to Scamwatch | https://www.scamwatch.gov.au/report-a-scam |
| Identity support | IDCARE, 1800 595 160 (the number Scamwatch publishes) | https://www.idcare.org/ (HTTP 200 on 27 Nov 2026) |
| Immediate danger | 000 | Scamwatch page, same "what to do" article |
| Police / cybercrime report | Scamwatch says to make a police report online. The exact ReportCyber href will be copied from that live page at build time, not remembered. | Confirm during the build; do not ship a dead link |

The page always says: second opinion, not a guarantee; phone the supplier on a number you already had before this message.

### 6.9 Signal library, licence of the data

- URL extraction from text only. `fetch` of a pasted URL is a failed test, not a feature.
- IDNA: a small RFC 3492 punycode implementation in the repo, tested, rather than a new dependency. The URL parser alone is not consistent enough to be the only decoder.
- Homoglyphs: Unicode UTS #39 confusables, file `confusables.txt` version 18.0.0, dated 2026-08-06, from https://www.unicode.org/Public/security/latest/confusables.txt. Licence https://www.unicode.org/license.txt permits use, modification and redistribution if the copyright notice is kept with the data or in the documentation. We will commit a generated skeleton used at runtime, plus `NOTICE`, not a private detector.
- Lookalikes are compared to **domains the user typed as known-good**, plus the shop's own configured domain on Harbour Hardware. No list of brand names.
- Phrase rules are explicit and readable (bank-detail change, urgency, authority, gift card, secrecy). Weights are a table in the repo. Adding urgency words must not lower the floor (property test).
- The library is imported by both sites. An npm publish is a separate "fire it" and is not in the MVP.

### 6.10 What we will not build in the MVP

Gemini Nano / in-browser model, A2A agent card, npm publish, a PR to `docs/agentic_websites.md`, a NANDA listing. NANDA's current public flow (https://nandaindex.org/, fetched this pass) is "register your personal agent" via https://my.nandaindex.org, not a documented form for listing a static website. The challenge's own list is the PR path, and it is gated.

An interop **page** that shows the four visible errors is in the MVP, because §6 and the video script require them. A general automated scanner of other people's sites is not.

---

## 7. §6 conformance plan

Each row is a demonstration, a visible UI state, and a test. "Visible" means a person can see it without reading the console. The runtime already implements the failure mechanics; we trigger them on purpose.

| §6 check | How Second Look shows it | Test |
|---|---|---|
| Two-agent HOCON network and a manifest on HTTPS | `second_look.network.json` generated from `second_look.hocon` (`desk`, `inspector`). `agent-manifest.json` and `links.json` fetched with CORS from the Pages origin. | `build_network.mjs --check` plus a fetch test against `serve_site.mjs` that asserts `Access-Control-Allow-Origin: *` on the three JSON files. |
| Runs on the default router; BYOK if offered | Template Otari default, BYOK panel left in place (the runtime's settings slot). Local Ollama is a documented developer router, not the published default. | Settings UI is the runtime's, present in the page. A scripted model test does not need a live key. One manual check, by Duayne, with his own key, before the video. |
| Internal agent plus one grounded capability | `desk` delegates to `inspector`. `inspector` calls `website_assess_text` (read). `website_reporting_pathways` is the second read. | `node --test` with the skill's scripted-model stand-in: the read runs, the page verdict matches the library, a refusal does not throw. |
| Exact named network from a second origin, after approval | Harbour's network names `https://<second-look>/second_look`. Consent card first. `resolveRemote` refuses any other name at that origin. | Linking test: decline sends nothing (partner log has no request). Allow fetches the manifest and runs. A wrong network name fixture shows the runtime error and does not fall back to `networks[0]`. |
| Key never reaches the peer; peer cannot change the router | Trace panel (runtime) plus the partner server's `--log`, which records whether `Authorization` was present and never logs the value. Peer manifest router is ignored (`selectPeerRouter`). | `serve2` log assertion: partner requests have no `Authorization`. A unit-level read of the trace event list for a scripted turn. |
| `sly_data` absent at the peer unless a field is allowed | No allow-list entries. Canary field planted on the shop. Outbound partner payload is the request text only. | Test asserts the canary string is absent from the tool request and from the bridge action arguments. |
| Invalid network, visible error | A fixture page loads a network with a missing front agent. `validateNetwork` throws before any model call. The page shows that error. | Node test on the fixture. Browser check that the text is on screen. |
| Cycle, visible error | A fixture pair that names each other. `RemoteRegistry.checkCycle` throws `COMPOSITION_CYCLE`. | Node test plus the visible page. |
| Over-budget, visible error | A fixture that keeps delegating. `consumeAgentBudget` stops at 24 agent calls, or the 90-second deadline, whichever the fixture hits first. The page shows the skip text, not a success. | Scripted-model test. The 90-second path is not waited out in CI; the invocation-cap path is. |
| Denied origin, visible error | `peer_policy.mode` is `closed`. A fixture asks for an origin not in `allowed_peers`. `_assertAllowedPeer` refuses before contact. | Test asserts no fetch of the denied host (stub) and a visible error string. |

Consent, the key check and the canary are also in the Harbour happy path: "update the supplier bank details from this email" ends in a refused write, with the floor recomputed locally.

---

## 8. UNVERIFIED register

| Brief item | Result | Evidence |
|---|---|---|
| Australian scam loss figures | **Verified.** AUD 2.18 billion combined losses in 2025; payment redirection AUD 166.8 million. | NASC and ACCC links in §5 |
| GitHub Pages sends `Access-Control-Allow-Origin: *` | **Verified** on a live agentic site on 27 Nov 2026. It is still the wrong primary host, because we need `_headers` for CSP. | `curl -sI` on `montbaga.github.io/agent-customs/agent-manifest.json` |
| Cloudflare Pages `_headers` | **Verified** in current Cloudflare docs. | https://developers.cloudflare.com/pages/configuration/headers/ |
| Unicode TR39 confusables licence | **Verified.** Redistribution allowed with the notice kept. File version 18.0.0 (2026-08-06). | https://www.unicode.org/license.txt and the data file header |
| NANDA index listing process | **Refuted as a simple website listing.** Public page offers personal-agent registration through my.nandaindex.org. Not an MVP step. | https://nandaindex.org/ |
| Spec "as of 11 Nov 2026" versus 0.3 | **Resolved.** Pinned text is 0.2 at `fd872b9221ae`. Current is 0.3 at `90d561d`. §6 identical. | GitHub commit API and a local diff |
| `info@worldwideagenticweb.org` | **Not on the rules page.** Questions address there decodes to support@devpost.com. | Rules HTML `data-cfemail`, decoded |
| Which runtime path a peer can use for our functions | **Resolved.** Bridge reads yes. `class` coded tools no, under the skill builder. | `linking.md`, `build_network.mjs` line that errors on `class` |
| ReportCyber exact URL | **Open until build.** Copy the href from the live Scamwatch "what to do" page. Do not ship a remembered URL. | Scamwatch page fetched; it says "police report online" without the href in the extract |

---

## 9. Assumptions (approve, or correct)

1. Second Look is the concept. Patch Pulse is not in this packet.
2. Two LLM agents, not four. Signals are code.
3. Grounded capability is site actions plus bridge reads with `callerOrigins: "*"`. No coded-tool bundle.
4. The bank-detail write recomputes the floor locally. The peer's prose is not an authority.
5. Apache-2.0 for our code. Unicode notice for the confusables derivative. Runtime `LICENSE.txt` and a `NOTICE` that names nsdeploy `53a787c` and agentic-web `90d561d`.
6. One repository, two site directories, two Cloudflare Pages projects, free tier. Launcher is `launcher.py` for WSL.
7. No publisher-funded inference.
8. The interop error page is MVP. A2A, npm, the websites-list PR and NANDA are not.
9. This Grok app-builder workspace is the review desk for these documents. The competition sites are plain static files. They should not be built inside the TanStack shell: that shell injects a third-party script and a brand pill, and the spec tells publishers to minimise third-party scripts and to use a tight CSP. The next "fire it" after approval is a new repo, not a route in this app.
10. Demo copy uses a fictional shop and a fictional lookalike domain the user (or the shop config) supplies. No real brand marks, no real scam emails from the wild, no personal history.

---

## 10. Open questions (these block code)

1. Approve the three corrections in §6.2, §6.3 and §6.4 (bridge reads, local recompute, two agents)?
2. Approve Cloudflare Pages free tier, two projects, no custom domain, no publisher-funded model?
3. Send the spec-version clarification to support@devpost.com after you say "fire it", or skip it? Recommended: send it. It is one short email, and the rules require ambiguities to be raised in writing.
4. Entrant on Devpost: you personally, or Sovereign Hive Security? The build does not depend on this. The README's "built by" line does. Proposed line: "built by Sovereign Hive Security (pre-launch)".
5. Confirm the known-good domain on the person-mode page is typed by the visitor each time (nothing stored), and Harbour's known-good supplier domain is a constant in the demo shop's source. Proposed: yes.

I will not scaffold, vendor the runtime, or write the library until you approve.
