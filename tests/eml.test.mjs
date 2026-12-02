import assert from "node:assert/strict";
import test from "node:test";
import { MAX_EML_BYTES, parseEml } from "../signals/eml.js";

test("a plain email keeps the from line and the body", () => {
  const raw = [
    "From: Accounts <accounts@harb0urtimber.com.au>",
    "Subject: Urgent: bank details have changed",
    "Content-Type: text/plain; charset=utf-8",
    "",
    "Please pay the new account.",
    "BSB 000-000",
  ].join("\r\n");
  const parsed = parseEml(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.truncated, false);
  assert.ok(parsed.text.includes("From: Accounts <accounts@harb0urtimber.com.au>"));
  assert.ok(parsed.text.includes("Please pay the new account."));
});

test("a folded from line is joined, and a reply-to is kept", () => {
  const raw = [
    "From: Accounts",
    " <accounts@harb0urtimber.com.au>",
    "Reply-To: other@evil.example",
    "Subject: Hello",
    "",
    "Body.",
  ].join("\n");
  const parsed = parseEml(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.ok(parsed.text.startsWith("From: Accounts <accounts@harb0urtimber.com.au>"));
  assert.ok(parsed.text.includes("Reply-To: other@evil.example"));
});

test("the plain part is used and an attachment is left out", () => {
  const raw = [
    "From: Bills <bills@harbourtimber.com.au>",
    "Subject: Invoice",
    'Content-Type: multipart/mixed; boundary="cut"',
    "",
    "--cut",
    "Content-Type: text/plain",
    "",
    "Pay at harbourtimber.com.au",
    "--cut",
    "Content-Type: text/html",
    "",
    "<p>Ignore this html</p>",
    "--cut",
    "Content-Type: application/pdf",
    "Content-Disposition: attachment; filename=bill.pdf",
    "Content-Transfer-Encoding: base64",
    "",
    "JVBERi0=",
    "--cut--",
    "",
  ].join("\r\n");
  const parsed = parseEml(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.ok(parsed.text.includes("Pay at harbourtimber.com.au"));
  assert.equal(parsed.text.includes("Ignore this html"), false);
  assert.equal(parsed.text.includes("JVBERi0"), false);
});

test("quoted-printable words are readable", () => {
  const raw = [
    "From: Accounts <accounts@example.com>",
    "Subject: =?utf-8?q?Hi?=",
    "Content-Type: text/plain",
    "Content-Transfer-Encoding: quoted-printable",
    "",
    "Caf=C3=A9 bill.",
  ].join("\r\n");
  const parsed = parseEml(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.ok(parsed.text.includes("Café bill."));
});

test("an empty file and a huge file are refused", () => {
  assert.equal(parseEml("   ").ok, false);
  const huge = parseEml(`From: a@b.example\r\n\r\n${"x".repeat(MAX_EML_BYTES)}`);
  assert.equal(huge.ok, false);
});
