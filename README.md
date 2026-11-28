# Second Look

A second opinion on a message that asks someone, or something, to pay or to change bank details. The verdict is computed in the browser from published rules. A model may explain it later. The model does not set it.

built by Sovereign Hive Pty Ltd (pre-launch)

## Run

From this directory:

```text
python3 launcher.py test
python3 launcher.py dev
python3 launcher.py shop
```

`dev` serves the desk at http://127.0.0.1:8080/ . `shop` serves Harbour Hardware at http://localhost:8081/ . `serve2` starts both. Open them under those two host names so the key cookie does not cross. The shop calls `http://127.0.0.1:8080/second_look` only after the consent card. The saved bank record changes only if the shop's own score is not high. Scoring needs no key. The assistant uses a local model at `http://127.0.0.1:11434/v1` (model `qwen2.5:7b`). If the settings ask for a key, type `local`. Nothing is uploaded.

## Spec

Built against MVP Profile 0.3 at `90d561d6185d3b5625f9d8055da4d259074af745`.
The text pinned by the challenge rules, as of 11 November 2026, is MVP Profile 0.2 at `fd872b9221ae`. Section 6 of those two files is identical.

Both networks are generated. Hosting is not done. The upload steps are in `docs/HTTPS.md`. Before a public deploy, replace the loopback partner URL.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`.
