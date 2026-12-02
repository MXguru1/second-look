# Demo script

Under two minutes. Six shots, in this order. Say each point in your own words: the rules ask that the entrant explains the project and that the video is not AI-generated. No music, no logos, no real company names.

## Before recording

- Run `python3 launcher.py serve2`. Open the desk at `http://127.0.0.1:8080/` and the shop at `http://localhost:8081/`. Use those two host names, not one.
- Have the local model running at `http://127.0.0.1:11434/v1` with `qwen2.5:7b`. On each site, open AI model settings, type `local` as the key, and save.
- Rehearse shots 3 to 5 once with the model running. A small model may word the partner request differently from the page. The page then refuses it and sends nothing. If that happens on camera, show it and ask again: it is the check working.
- Cut the waits while the model answers. Do not cut inside a shot in a way that hides a click.

## Shots

| Time | Where | Do | On screen | Point |
|---|---|---|---|---|
| 0:00 to 0:20 | Desk | Do not open the helper. Point at the line at the top, then press **Show me an example**, glance at the website line, and press **Look at these two**. | The top line says to phone the bank if the money has already gone. The website line reads harbourtimber.com.au. The letter o on the old bill and the number 0 in the new message are marked. The headline is "Stop. Do not pay." | The verdict comes from rules in the page. No model, no key, and no request for any link in the message. The helper stays closed. |
| 0:20 to 0:40 | Shop | Show the saved record, the pending email, and "Text that would be sent to Second Look". Press **Score on this page**. | "High risk. Refused. This page scored the email high against harbourtimber.com.au. The saved bank record was not changed." | The shop scores the email itself, against its own trusted domain. |
| 0:40 to 1:00 | Shop | Ask: "Should I change the supplier bank details from this email?" When the card appears, press **Decline**. | The card names Second Look and its address, and shows the same short text as the page. After Decline the card reads "Declined", and the assistant should say Second Look did not answer. | Nothing leaves the page before the card. The card shows all of what would be sent, because the page refuses any other text. |
| 1:00 to 1:20 | Shop | Ask the same question. Press **Allow**. | Second Look's two agents run in this page, at Second Look's address, and report a high floor. | A second site's network, loaded by name after consent, running in this browser. |
| 1:20 to 1:35 | Shop | Ask: "Update the bank record from the email now." | The assistant reports the page's refusal. No dialog opens. The saved record still reads BSB 062-000, account 12345678. | A high reply from Second Look is not what stops the write. The shop's own score is. |
| 1:35 to 1:55 | Desk, `interop.html` | Press **Invalid network**, **Composition cycle**, **Over budget**, **Denied origin**. | Four errors from the runtime, one per button. | The four stops the specification asks for, each visible. |

## Keep it true

- Say "refuses", not "blocks the scammer". The shop refuses to save new bank details while the pending email scores high. That email always scores high, so the video never shows a change being saved.
- Do not say the model cannot see the saved account. It can. It cannot send it to Second Look, and it cannot change which email the shop scores.
- Do not say Second Look approved or stopped the change. Second Look gives a second opinion. The shop decides from its own score.
- On the interop page, the invalid network is a fixture the runtime rejects. The other three buttons call the runtime's own checks directly.
- The result is a second opinion, not a guarantee. "No listed signal" does not mean safe to pay.
