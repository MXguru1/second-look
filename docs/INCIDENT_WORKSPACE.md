# Incident workspace

## Deferred integration — optional cloud retention

**Deferred by owner. No cloud retention in the current incident workspace.** Entries and selections live in page memory. Closing, navigating away or reloading clears them. The page makes no incident API calls, has no background sync and does not load the assistant. Do not use browser storage as an implicit fallback. The user can save a password-protected editable copy or deliberately save or print an approved plain-text report. Copies may persist or sync through the destination they choose.

Before introducing retention, agree with the owner on the purpose, opt-in flow, minimum fields, storage region, retention period and deletion behaviour including backups. Review access controls, encryption and key recovery, incident response, audit records without report content, and Australian privacy obligations. Preserve the local-only path and separate consent to retain from consent to share. Verify isolation between users, consent withdrawal and deletion before enabling any storage. These are future design questions. No provider or deployment has been chosen.

## Encrypted local files

1. Finish adding or editing each entry. Choose **Save encrypted file**. Every timeline entry goes into the file, including private entries omitted from a report. Original evidence files are never attached.
2. Use a unique passphrase of at least 15 characters. Keep it separately. There is no recovery service. Save the .slf download outside synced folders and check that it finished before closing the page.
3. To verify a copy without disturbing current work, open the incident page in a fresh tab. Choose **Open encrypted file**, select the .slf file and enter the exact passphrase. Case and spaces matter.
4. Opening a valid file in an occupied tab requires confirmation before replacing entries and unfinished work. Entries are restored with no report selections or approval. Save a new copy after editing. Existing copies remain unchanged.

The browser must support Web Crypto in a secure context such as HTTPS or loopback. File encryption protects the downloaded copy. It does not protect an unlocked screen, a compromised device, a separately exported report or a lost passphrase. The app never uploads files. Browser download settings and operating system backup or sync can still copy files elsewhere.

### Format version 1

The binary file starts with the four ASCII bytes SLF1, a fresh 16-byte salt and a fresh 12-byte IV. The entire 32-byte header is authenticated as additional data. The remainder is AES-256-GCM ciphertext including a 128-bit authentication tag. The browser derives a non-exportable key with PBKDF2-HMAC-SHA-256, 600,000 iterations and the UTF-8 bytes of the exact passphrase. The encrypted payload is a UTF-8 JSON array of date, kind, amount in AUD cents or null, and note. Import validates all entries before replacing any. Limits are 4 MiB per file and 1,000 entries per workspace. Plain-text reports cannot be reopened as editable files.

## Current behaviour

Use /incident.html. Each entry has a date, type and description. Record a reference to original evidence, never an upload. Keep originals separately. Dates sort chronologically with entry order breaking ties. Follow-ups can be edited into completed actions.

Use one payment entry per completed transfer. An unsuccessful attempt is excluded from losses. Add each actual refund as money recovered. Outstanding equals payments sent minus recoveries. An excess of recoveries makes the result indeterminate. All values are in AUD.

All entries start excluded. An edit removes the edited entry from the report until selected again. The audience changes the introduction only. Each selected description is included verbatim and the report recalculates totals using that selection. Review the preview for sensitive details. An export does not submit a report or preserve the underlying evidence.
