# HTTPS

## Production on Netlify

Both projects deploy from the `main` branch of [MXguru1/second-look](https://github.com/MXguru1/second-look). Leave the base directory empty so Netlify runs `python3 launcher.py package` at the repository root. This copies the shared signal modules into both sites.

| Project | Publish directory |
| --- | --- |
| [Second Look](https://sovereign-second-look.netlify.app/) | `dist/second-look` |
| [Harbour Hardware](https://harbour-hardware-shop.netlify.app/) | `dist/harbour-hardware` |

After a push to `main`, check that both production deploys show the same Git commit as GitHub. If a site falls behind, check its repository link, branch, build command and publish directory before retrying the build. A manual upload can leave the project settings unchanged.

## HOCON, as this runtime reads it

The authoring reference is the Neuro SAN agent network HOCON file, `cognizant-ai-lab/neuro-san` `docs/agent_hocon_reference.md`. The published file is the resolved JSON, not the HOCON. `launcher build` writes that JSON. Do not edit it.

A network in this profile uses these keys.

| Key | Where | What this tree does |
|---|---|---|
| `metadata.description` | network | One sentence. Public. |
| `llm_config.model_name` | network | A hint. The caller's active router wins when the network is loaded as a peer. Both files say `qwen2.5:7b`. |
| `max_steps` | network | Bound on the agent loop. Both files say 8. |
| `tools` | network | The agents. `second_look` has `desk` and `inspector`. `harbour_accounts` has `clerk`. |
| `name` | agent | Unique inside that one network. |
| `function.description` | agent | Shown to the calling model. |
| `function.parameters` | agent | JSON Schema. The only input is `request`. |
| `instructions` | agent | Public. Not a place to hide a rule. |
| `tools` | agent | Names of internal agents, or one `http`/`https` URL. The last path segment is the peer network name. |

These server keys are in the same reference and are not in these files: `class`, `command`, `toolbox`, `middleware`, `error_formatter`. The builder rejects `class`. A coded tool is optional in the profile and this entry does not ship one.

`sly_data` is the private channel. The reference default, and the vendored runtime, agree:

- Omitted `allow` sends nothing to an external agent, accepts nothing from one, and returns nothing to an upstream caller.
- `filterSlyData` in `runtime/kernel.js` returns `{}` when the allow list is missing or empty.
- The same `allow` block does not apply between `desk` and `inspector`. They are inside one network.
- A value of `["*"]` would forward every key. Do not add it.
- The front agent may advertise `function.sly_data_schema`. Neither front agent does. There is no private field to ask the visitor for.

Write an `allow` block only when a named field must cross. Leave it off until then.

## WebGPU

The vendored client does one thing. It `POST`s `{model, messages, stream: true, tools}` to `{llm_router.base_url}/chat/completions` and, when a key is saved, sends `Authorization: Bearer` on that request only (`runtime/llm.js`).

WebGPU inference, including WebLLM, runs the model inside the page. It is not that endpoint. Profile 0.3 lists it under section 7, Extensions, not under the section 6 checks. The weights would also be fetched from a host the page CSP does not allow.

The local path that already matches the client is Ollama on `http://127.0.0.1:11434/v1`. That uses the machine GPU through Ollama, not WebGPU. Do not add a second inference client to the vendored runtime.

## Setting up other hosts

1. Choose two host names. They must be different origins. `https://desk.example/` and `https://shop.example/` are the placeholders below.
2. Replace the loopback partner with the desk's public URL. In `sites/harbour-hardware/harbour_accounts.hocon`, change the tool URL and the `link_labels` key to `https://desk.example/second_look`. In `sites/harbour-hardware/agent-manifest.json`, set `allowed_peers` to `["https://desk.example"]`. In `sites/harbour-hardware/shop-data.js`, set `SECOND_LOOK_PAGE` and `SECOND_LOOK_NETWORK` to the same public values. In `sites/harbour-hardware/bridge/bridge-actions.js`, set `CALLERS` to the origins that may read the shop. The desk does not call the shop, so that list can stay empty until a caller exists.
3. Leave the desk's `allowed_peers` empty. It calls nobody.
4. Run `python3 launcher.py build`, then `python3 launcher.py test`.
5. Edit both `_headers` page policies before packaging. `style-src 'self'` blocks the inline styles the runtime sets, so the assistant will not mount. Add `'unsafe-inline'` to `style-src`. Put the other origin in `connect-src` and `frame-src`. Put the router origin in `connect-src`. Do not add `frame-ancestors` or `X-Frame-Options` on `bridge/`.
6. Run `python3 launcher.py package`. Upload `dist/second-look` and `dist/harbour-hardware`. Do not upload the git tree. `sites/*/signals/` is gitignored and is copied in only by package.

`SECOND_LOOK_FIRE='fire it' python3 launcher.py deploy` prints these steps. It does not read a token and it does not upload.

## Cloudflare Pages

Create two projects. Upload `dist/second-look` to one and `dist/harbour-hardware` to the other. Attach one host name to each. Pages serves both on HTTPS.

One host with two paths is one origin. Do not do that. The shop and the desk must not share an origin, or the loopback key cookie crosses and the second-origin check is void.

After both are up, from a shell:

```text
curl -sI https://desk.example/agent-manifest.json | grep -i access-control-allow-origin
curl -sI https://shop.example/agent-manifest.json | grep -i access-control-allow-origin
```

Each answer must contain `*`. Then open the shop, decline the card once, and allow it once. The desk request must carry no `Authorization` header.

The published router may stay `http://127.0.0.1:11434/v1`. That calls Ollama on the visitor's machine, not a server you run. An HTTPS page requesting loopback HTTP is mixed content, so confirm the assistant still reaches Ollama after the upload. Do not put a real provider key in the manifest.
