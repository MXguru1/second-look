import assert from "node:assert/strict";
import test from "node:test";
import { hostToUnicode, punycodeDecode, punycodeEncode } from "../signals/punycode.js";

const RFC = [
  ["\u0644\u064a\u0647\u0645\u0627\u0628\u062a\u0643\u0644\u0645\u0648\u0634\u0639\u0631\u0628\u064a\u061f", "egbpdaj6bu4bxfgehfvwxn"],
  ["\u4ed6\u4eec\u4e3a\u4ec0\u4e48\u4e0d\u8bf4\u4e2d\u6587", "ihqwcrb4cv8a8dqg056pqjye"],
  ["Pro\u010dprost\u011bnemluv\u00ed\u010desky", "Proprostnemluvesky-uyb24dma41a"],
  ["Porqu\u00e9nopuedensimplementehablarenEspa\u00f1ol", "PorqunopuedensimplementehablarenEspaol-fmd56a"],
];

test("RFC 3492 vectors encode and decode", () => {
  for (const [unicode, ascii] of RFC) {
    assert.equal(punycodeEncode(unicode), ascii);
    assert.equal(punycodeDecode(ascii), unicode);
    const split = ascii.lastIndexOf("-");
    const upper = split < 0 ? ascii.toUpperCase() : `${ascii.slice(0, split)}-${ascii.slice(split + 1).toUpperCase()}`;
    assert.equal(punycodeDecode(upper), unicode);
  }
});

test("punycode round-trip on mixed labels", () => {
  const samples = ["hello", "caf\u00e9", "\u043f\u0440\u0438\u0432\u0435\u0442", "a-b", "xn", "m\u00fcnchen"];
  for (const sample of samples) {
    assert.equal(punycodeDecode(punycodeEncode(sample)), sample);
  }
});

test("hostToUnicode decodes an xn-- label and lowercases the rest", () => {
  const host = `XN--${punycodeEncode("m\u00fcnchen")}.Example.COM`;
  assert.equal(hostToUnicode(host), "m\u00fcnchen.example.com");
});

test("bad punycode throws", () => {
  assert.throws(() => punycodeDecode("\u00e9-"), /ASCII/);
});
