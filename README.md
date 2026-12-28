# Second Look

A second opinion before you pay, or before you change a bank account you have saved. The verdict is computed in the browser from published rules. A model may explain it later. The model does not set it, and it cannot lower it.

Built by Sovereign Hive Security

## Start with Second Look

[Open Second Look](https://sovereign-second-look.netlify.app/) or go straight to the help you need.

- [It's happening right now](https://sovereign-second-look.netlify.app/now) gives immediate steps during a call or chat.
- [I don't know what to do](https://sovereign-second-look.netlify.app/guided) asks one optional question at a time. You can skip straight to the steps.
- [I have no one to ask](https://sovereign-second-look.netlify.app/on-my-own) explains how to check independently and where to find professional support.
- [Check a message](https://sovereign-second-look.netlify.app/message) or [check a conversation](https://sovereign-second-look.netlify.app/message?view=conversation) for signs of pressure. You can also [get help without pasting anything](https://sovereign-second-look.netlify.app/help).
- [Recovery steps](https://sovereign-second-look.netlify.app/recovery) help after a payment or disclosure. [My incident](https://sovereign-second-look.netlify.app/incident) lets you organise details and choose whether to save an encrypted file. See [how the workspace handles your information](docs/INCIDENT_WORKSPACE.md).

## Run

From this directory:

```text
python3 launcher.py test
python3 launcher.py dev
python3 launcher.py shop
```

`dev` serves the desk at http://127.0.0.1:8080/ . `shop` serves Harbour Hardware at http://localhost:8081/ . `serve2` starts both. Open them under those two host names so the key cookie does not cross.

To compare bills, open the desk and put an old bill on the left and the new message on the right, then press **Look at these two**. The page shows the website it took from the old bill and waits for you to correct it. Scoring needs no account and no key. A message over 20,000 characters is not scored. If the money has already gone, the first line on the page says to phone the bank.

The public desk is https://sovereign-second-look.netlify.app/ . The public shop is https://harbour-hardware-shop.netlify.app/ . They are different hosts, so the key cookie does not cross. The shop calls `https://sovereign-second-look.netlify.app/second_look` only after the consent card, and only with the fixed short email on the page. The shop scores that email itself against `harbourtimber.com.au`. The saved bank record changes only if that local score is not high.

`dev` still serves a local desk at http://127.0.0.1:8080/ and `shop` still serves a local shop at http://localhost:8081/ . The shop's published partner is the public desk, not the local one.

The assistant is optional and closed. It uses a local model at `http://127.0.0.1:11434/v1` (model `qwen2.5:7b`). If the settings ask for a key, type `local`. The check above it does not use the model. Nothing is uploaded by these commands.

## Spec

Built against MVP Profile 0.3 at `90d561d6185d3b5625f9d8055da4d259074af745`.
The text pinned by the challenge rules, as of 11 November 2026, is MVP Profile 0.2 at `fd872b9221ae`. Section 6 of those two files is identical. A maintainer of the profile said on 20 November 2026 that either version is acceptable.

Both networks are generated. The two public sites are up. What is still yours before a submission is in `docs/READY.md`.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`.
