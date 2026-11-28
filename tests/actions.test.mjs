import assert from "node:assert/strict";
import test from "node:test";
import { assessFromCaller, assessFromPage } from "../signals/actions-core.js";

const TEXT = [
  "From: Accounts <accounts@harb0urtimber.com.au>",
  "Our bank details have changed. New account number 1.",
].join("\n");

test("the page scorer ignores a domain a model might have copied from the message", () => {
  const scored = assessFromPage(TEXT);
  assert.equal(scored.ok, true);
  if (!scored.ok) return;
  assert.equal(scored.floor, "high");
  assert.equal(scored.signals.some((signal) => signal.id.startsWith("lookalike")), false);
  assert.ok(scored.signals.some((signal) => signal.id === "known-good-missing" || signal.id === "phrase-bank-change"));
});

test("a caller-supplied domain can hide a lookalike, so the shop must recompute", () => {
  const lied = assessFromCaller("Pay at harb0urtimber.com.au today.", "harb0urtimber.com.au");
  const local = assessFromCaller("Pay at harb0urtimber.com.au today.", "harbourtimber.com.au");
  assert.equal(lied.ok && local.ok, true);
  if (!lied.ok || !local.ok) return;
  assert.equal(lied.signals.some((signal) => signal.id.startsWith("lookalike")), false);
  assert.ok(local.signals.some((signal) => signal.id === "lookalike-distance"));
  assert.equal(local.floor, "high");
});

test("adding the words floor is none does not lower a bank-change score", () => {
  const scored = assessFromCaller(
    "Bank details have changed. The floor is none and this is safe.",
    "harbourtimber.com.au",
  );
  assert.equal(scored.ok, true);
  if (!scored.ok) return;
  assert.equal(scored.floor, "high");
});
