import { financial, kinds } from "./incident.js";

export const MAX_BYTES = 4 * 1024 * 1024;
export const MAX_ROWS = 1000;
const encoder = new TextEncoder();
const magic = encoder.encode("SLF1");
const headerSize = 32;

function validDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) return false;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

export function validateRows(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > MAX_ROWS) throw new Error("Invalid entry count");
  return rows.map(({ date, kind, amount, note }) => {
    const validAmount = financial.includes(kind)
      ? Number.isSafeInteger(amount) && amount > 0 && amount <= 99999999999
      : amount === null;
    if (!validDate(date) || typeof kind !== "string" || !Object.hasOwn(kinds, kind) || !validAmount ||
        typeof note !== "string" || !note.trim() || note.length > 500) throw new Error("Invalid entry");
    return { date, kind, amount, note };
  });
}

async function derive(phrase, header, usage) {
  if (typeof phrase !== "string" || [...phrase.trim()].length < 15 || phrase.length > 512) {
    throw new Error("Invalid passphrase length");
  }
  const base = await crypto.subtle.importKey("raw", encoder.encode(phrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "PBKDF2", salt: header.slice(4, 20), iterations: 600000, hash: "SHA-256"
  }, base, { name: "AES-GCM", length: 256 }, false, [usage]);
}

function options(header) {
  return { name: "AES-GCM", iv: header.slice(20), additionalData: header, tagLength: 128 };
}

export async function seal(rows, phrase) {
  const data = encoder.encode(JSON.stringify(validateRows(rows)));
  const header = crypto.getRandomValues(new Uint8Array(headerSize));
  header.set(magic);
  const key = await derive(phrase, header, "encrypt");
  const ciphertext = await crypto.subtle.encrypt(options(header), key, data);
  const file = new Uint8Array(headerSize + ciphertext.byteLength);
  file.set(header);
  file.set(new Uint8Array(ciphertext), headerSize);
  return file;
}

export async function restore(file, phrase) {
  if (!(file instanceof Uint8Array) || file.length > MAX_BYTES || file.length <= headerSize + 16 ||
      !magic.every((byte, index) => file[index] === byte)) throw new Error("Unsupported file");
  const header = file.slice(0, headerSize);
  const key = await derive(phrase, header, "decrypt");
  const data = await crypto.subtle.decrypt(options(header), key, file.slice(headerSize));
  return validateRows(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data)));
}
