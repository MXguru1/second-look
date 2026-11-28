# Signal floor

The floor is the highest level among the signals that fired. Adding a signal cannot lower it. Levels, from low to high: `none`, `low`, `medium`, `high`.

| Signal | Level | Rule |
|---|---|---|
| `phrase-bank-change` | high | A payment word (bank, bsb, iban, account number, account details, sort code, swift) and a change word (have changed, has changed, now changed, new bank, new account, updated bank, updated account, please update your records, payment details) both appear. |
| `phrase-gift-card` | high | gift card, google play card, itunes, or steam wallet. |
| `lookalike-skeleton` | high | A host in the paste has the same UTS #39 skeleton as a known-good domain the user typed, and the hosts are not the same string. |
| `lookalike-distance` | high | The decoded host is one code point away from a known-good domain, and the shorter host is at least 5 code points. |
| `lookalike-distance` | medium | Two code points away, and the shorter host is at least 10 code points. |
| `punycode-label` | medium | A label starts with `xn--`. |
| `punycode-undecodable` | medium | A label claimed to be punycode and did not decode. |
| `phrase-urgency` | medium | urgent, immediately, right away, within 24 hours, asap, final notice, overdue, or act now. |
| `phrase-authority` | medium | managing director, this is the ceo, do not discuss, as discussed on the phone, or accounts payable. |
| `phrase-secrecy` | medium | do not call, don't call, do not tell, keep this between us, or this is confidential. |
| `known-good-missing` | low | The paste contains a host and the user gave no known-good domain, so the lookalike check did not run. |

Lookalikes are compared only with domains passed in by the caller. There is no list of brand names.

A paste over 20,000 characters is refused and is not given a floor.

`none` means no listed signal fired. The page says that is not a guarantee.
