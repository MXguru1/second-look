/**
 * RFC 3492 punycode, for one label. Public standard, written for this project.
 * https://www.rfc-editor.org/rfc/rfc3492
 */

const BASE = 36;
const TMIN = 1;
const TMAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;
const DELIMITER = "-";
const MAX_CODE_POINT = 0x10ffff;

/**
 * @param {number} delta
 * @param {number} numPoints
 * @param {boolean} firstTime
 * @returns {number}
 */
function adapt(delta, numPoints, firstTime) {
  let next = firstTime ? Math.floor(delta / DAMP) : delta >>> 1;
  next += Math.floor(next / numPoints);
  let k = 0;
  while (next > Math.floor(((BASE - TMIN) * TMAX) / 2)) {
    next = Math.floor(next / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * next) / (next + SKEW));
}

/**
 * @param {number} code
 * @returns {number}
 */
function decodeDigit(code) {
  if (code >= 48 && code <= 57) return code - 22;
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  return BASE;
}

/**
 * @param {number} digit
 * @returns {string}
 */
function encodeDigit(digit) {
  if (digit < 26) return String.fromCharCode(digit + 97);
  return String.fromCharCode(digit - 26 + 48);
}

/**
 * @param {string} input
 * @returns {string}
 */
export function punycodeDecode(input) {
  if (typeof input !== "string") {
    throw new Error("punycode decode expected a string");
  }
  const output = [];
  const nStart = INITIAL_N;
  let n = nStart;
  let i = 0;
  let bias = INITIAL_BIAS;
  let basicEnd = input.lastIndexOf(DELIMITER);
  if (basicEnd < 0) basicEnd = 0;
  for (let j = 0; j < basicEnd; j += 1) {
    const code = input.charCodeAt(j);
    if (code >= 128) throw new Error("punycode basic section is not ASCII");
    output.push(code);
  }
  let index = basicEnd > 0 ? basicEnd + 1 : 0;
  while (index < input.length) {
    const oldi = i;
    let w = 1;
    let k = BASE;
    for (;;) {
      if (index >= input.length) throw new Error("punycode truncated");
      const digit = decodeDigit(input.charCodeAt(index));
      index += 1;
      if (digit >= BASE) throw new Error("punycode bad digit");
      if (digit > Math.floor((Number.MAX_SAFE_INTEGER - i) / w)) {
        throw new Error("punycode overflow");
      }
      i += digit * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      const baseMinusT = BASE - t;
      if (w > Math.floor(Number.MAX_SAFE_INTEGER / baseMinusT)) {
        throw new Error("punycode overflow");
      }
      w *= baseMinusT;
      k += BASE;
    }
    const outLen = output.length + 1;
    bias = adapt(i - oldi, outLen, oldi === 0);
    if (i / outLen > MAX_CODE_POINT - n) throw new Error("punycode overflow");
    n += Math.floor(i / outLen);
    i %= outLen;
    if (n > MAX_CODE_POINT) throw new Error("punycode code point out of range");
    output.splice(i, 0, n);
    i += 1;
  }
  return String.fromCodePoint(...output);
}

/**
 * @param {string} input
 * @returns {string}
 */
export function punycodeEncode(input) {
  if (typeof input !== "string") {
    throw new Error("punycode encode expected a string");
  }
  const codes = Array.from(input, (ch) => ch.codePointAt(0) ?? 0);
  const basic = [];
  for (const code of codes) {
    if (code < 128) basic.push(String.fromCharCode(code));
  }
  let n = INITIAL_N;
  let delta = 0;
  let bias = INITIAL_BIAS;
  let h = basic.length;
  const b = h;
  let output = basic.join("");
  if (b > 0) output += DELIMITER;
  while (h < codes.length) {
    let m = MAX_CODE_POINT + 1;
    for (const code of codes) {
      if (code >= n && code < m) m = code;
    }
    if (m - n > Math.floor((Number.MAX_SAFE_INTEGER - delta) / (h + 1))) {
      throw new Error("punycode overflow");
    }
    delta += (m - n) * (h + 1);
    n = m;
    for (const code of codes) {
      if (code < n) {
        delta += 1;
        if (delta > Number.MAX_SAFE_INTEGER) throw new Error("punycode overflow");
      }
      if (code === n) {
        let q = delta;
        let k = BASE;
        for (;;) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
          if (q < t) break;
          output += encodeDigit(t + ((q - t) % (BASE - t)));
          q = Math.floor((q - t) / (BASE - t));
          k += BASE;
        }
        output += encodeDigit(q);
        bias = adapt(delta, h + 1, h === b);
        delta = 0;
        h += 1;
      }
    }
    delta += 1;
    n += 1;
  }
  return output;
}

/**
 * @param {string} host
 * @returns {string}
 */
export function hostToUnicode(host) {
  if (typeof host !== "string" || host.length === 0 || host.length > 253) {
    throw new Error("host length is not usable");
  }
  const labels = host.split(".");
  return labels
    .map((label) => {
      if (label.length === 0 || label.length > 63) {
        throw new Error("label length is not usable");
      }
      const lower = label.toLowerCase();
      if (lower.startsWith("xn--")) {
        return punycodeDecode(lower.slice(4));
      }
      return lower;
    })
    .join(".");
}
