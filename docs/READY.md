# Ready for a submission

This is a checklist, not a submission. Nothing here uploads, pushes, or emails anyone.

## What the entry is

Second Look checks a request before someone pays or changes saved bank details. The warning comes from fixed rules in the browser. An optional helper can talk about it. The helper cannot lower the warning. A separate demo shop, Harbour Hardware, loads the desk's published network only after a consent card, scores the same email again itself, and refuses a high-risk bank-detail write.

Say "check a request before you pay or change bank details." Do not say the page verifies a sender, stops a scammer, or guarantees the money is safe.

The company line is "built by Sovereign Hive Pty Ltd (pre-launch)". No price, no sign-up, no waitlist that takes payment.

## What is already in this tree

- The desk: old bill beside the new message, the changed character marked, the website from the old bill shown before the check, a too-long message refused instead of scored, and "phone the bank" above the copying lesson.
- The shop: fixed partner text, local rescore, bank write refused when that score is high.
- Section 6 on loopback, as listed in `docs/CONFORMANCE.md`.
- A two-minute shot list in `docs/DEMO_SCRIPT.md`.
- Tests: `python3 launcher.py test`.

## What is still yours

1. Read the desk once at `http://127.0.0.1:8080/` with `python3 launcher.py dev`. Press **Show me an example**, read the website line, press **Look at these two**.
2. Say whether this tree should be committed and pushed. GitHub is behind this tree until you say to push.
3. Name two HTTPS hosts. Then run `node scripts/set_hosts.mjs` with those origins, add `--write` when the list looks right, then `python3 launcher.py build`. Reword the shop sentence that `set_hosts.mjs` prints as "by hand". The steps are in `docs/HTTPS.md`. This repo does not upload.
4. Record the video from `docs/DEMO_SCRIPT.md` in your own voice. Under two minutes. No music. No Gmail, Outlook, or a real bank on screen. Use the made-up Harbour Timber bill.
5. Paste the Devpost answers yourself. A draft is below. Change it if a click does not match what you just saw.
6. After it is up, both sites stay available through at least 19 January 2027. The deadline named in the challenge is Tuesday 12 January 2027, 02:00 Brisbane.

## Devpost draft

**Name.** Second Look

**Tagline.** Check a request before you pay or change bank details.

**About.** Second Look is a second opinion on a message that asks for money or for a new bank account. You put an old bill you trust beside the new message. The page marks what is different, including one changed letter in a website, and tells you what to do. The warning is computed in the browser from fixed rules. It does not fetch links in the message, it does not need an account, and a model cannot lower it. If you have already paid, the first line tells you to phone your bank on a number you already had.

The same rules are published as an agent network. A second site, a made-up shop, can load that network by name after you agree, and only with the short text shown on the card. The shop scores the email again itself before it will change a saved bank record. A high score refuses the change.

**Built with.** The desk and the shop are static sites. The agent runtime is the published reference from the Worldwide Agentic Web profile. Scoring is this project's own rules.

**Try it.** Scoring needs no key. Open the desk, press "Show me an example", then "Look at these two". The helper at the bottom is optional. For the agent checks, open the shop on a different host name and ask it whether to change the supplier bank details. The card appears before anything is sent.

**Limits.** No warning is a guarantee. "Nothing obvious stood out" is not permission to pay. The page cannot see your email, and it does not decide that a business is real. Phone the organisation on a number you already had.
