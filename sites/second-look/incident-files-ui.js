import { MAX_BYTES, seal, restore } from "./incident-file.js";

export function installFiles({ read, replace, unfinished }) {
  const get = id => document.getElementById(id);
  const dialog = get("file-dialog");
  const form = get("file-form");
  const submit = get("file-submit");
  const status = get("file-status");
  const error = get("file-error");
  const input = get("source-file");
  const phrase = get("phrase");
  const repeat = get("repeat-phrase");
  let saving = false;
  let generation = 0;

  function reset() {
    generation++;
    form.reset();
    error.textContent = "";
    submit.disabled = false;
    if (dialog.open) dialog.close();
  }

  function start(save) {
    reset();
    saving = save;
    status.textContent = "";
    if (saving && unfinished()) {
      status.textContent = "Finish or clear the entry in progress before saving.";
      return;
    }
    get("file-label").hidden = input.disabled = saving;
    get("repeat-label").hidden = repeat.disabled = !saving;
    get("file-title").textContent = saving ? "Save an encrypted copy" : "Open an encrypted copy";
    get("file-info").textContent = saving
      ? "Includes all " + read().length + " entries, even those excluded from reports. Use a unique passphrase of 15 to 512 characters. Keep it separately. There is no password reset. Choose a private folder outside cloud sync."
      : "Use the original passphrase. Opening replaces this tab’s entries after confirmation. Your file stays on this device.";
    submit.textContent = saving ? "Download encrypted copy" : "Unlock file";
    dialog.showModal();
  }

  async function saveFile(token, password) {
    const bytes = await seal(read(), password);
    if (token !== generation) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
    link.download = "second-look-" + new Date().toISOString().replaceAll(":", "-") + ".slf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    status.textContent = "Download requested. Confirm the .slf file is saved before leaving. Later edits need a new copy.";
    reset();
  }

  async function openFile(token, password) {
    const file = input.files[0];
    if (!file || file.size > MAX_BYTES) throw new Error("Invalid file");
    const entries = await restore(new Uint8Array(await file.arrayBuffer()), password);
    if (token !== generation) return;
    if ((read().length || unfinished()) &&
        !confirm("Replace all current entries and unfinished work with " + entries.length + " entries from this file?")) {
      reset();
      status.textContent = "Opening cancelled. Your entries are unchanged.";
      return;
    }
    replace(entries);
    reset();
    status.textContent = "Opened " + entries.length + " entries. Select entries again to prepare a report.";
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (saving && ([...phrase.value.trim()].length < 15 || phrase.value.length > 512)) {
      error.textContent = "Use at least 15 characters excluding leading and trailing spaces, up to 512 in total.";
      return;
    }
    if (saving && repeat.value !== phrase.value) {
      error.textContent = "The passphrases don’t match. Please enter them again.";
      return;
    }
    const token = generation;
    submit.disabled = true;
    error.textContent = "Working…";
    try {
      await (saving ? saveFile(token, phrase.value) : openFile(token, phrase.value));
    } catch {
      if (token !== generation) return;
      phrase.value = repeat.value = "";
      error.textContent = saving ? "Could not save this copy. Keep this tab open and try again."
        : "Could not open this copy. Check the passphrase and use an intact Second Look file up to 4 MiB. Your entries are unchanged.";
      submit.disabled = false;
      phrase.focus();
    }
  });

  get("file-actions").hidden = false;
  if (!globalThis.crypto?.subtle || !dialog.showModal) {
    get("open-file").hidden = get("save-file").hidden = true;
    status.textContent = "Encrypted files require a modern browser on HTTPS or localhost.";
    return;
  }
  get("save-file").addEventListener("click", () => start(true));
  get("open-file").addEventListener("click", () => start(false));
  get("file-cancel").addEventListener("click", reset);
  dialog.addEventListener("cancel", reset);
  window.addEventListener("pagehide", reset);
}
