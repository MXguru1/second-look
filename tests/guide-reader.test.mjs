import test from "node:test";
import assert from "node:assert/strict";
import { guideReader } from "../sites/second-look/guide-reader.js";
import { stepsFor } from "../sites/second-look/visual-steps.js";

const remote = { lang: "en-AU", localService: false };
const local = { lang: "en-GB", localService: true };
const aussie = { lang: "en-AU", localService: true };

function setup(voices) {
  const calls = [];
  const states = [];
  const synth = {
    getVoices: () => voices,
    speak: line => calls.push(line),
    cancel: () => calls.push("cancel"),
    pause: () => calls.push("pause"),
    resume: () => calls.push("resume")
  };
  class Line { constructor(text) { this.text = text; } }
  const reader = guideReader(synth, Line, state => states.push(state));
  return { reader, calls, states, synth };
}

test("silent until requested, even as local voices arrive or disappear", () => {
  const voices = [remote, { lang: "en" }, { ...local, lang: "fr" }];
  const { reader, calls } = setup(voices);
  assert.equal(reader.available(), false);
  voices.push(local);
  assert.equal(reader.available(), true);
  voices.pop();
  reader.read("copy", true, 0);
  reader.stop();
  assert.deepEqual(calls, []);
  assert.equal(guideReader(null, null, () => {}).available(), false);
});

test("only fixed guide steps reach an explicitly local English voice", () => {
  const { reader, calls } = setup([remote, local, aussie]);
  for (const task of ["copy", "bills", "file", "report"]) {
    for (const phone of [true, false]) {
      for (const [index, [, title, words]] of stepsFor(task, phone).entries()) {
        reader.read(task, phone, index);
        const line = calls.at(-1);
        assert.equal(line.text, title + ". " + words);
        assert.equal(line.voice, aussie);
        assert.equal(line.lang, aussie.lang);
        line.onend();
      }
    }
  }
});

test("pause, resume, stop and late events cannot restart or clear another step", () => {
  const { reader, calls, states } = setup([local]);
  reader.read("file", false, 1);
  const first = calls[0];
  assert.equal(first.voice, local);
  reader.togglePause();
  reader.togglePause();
  reader.stop();
  assert.deepEqual(calls.slice(1), ["pause", "resume", "cancel"]);
  reader.read("file", false, 2);
  first.onerror();
  first.onend();
  assert.equal(states.at(-1), "reading");
  calls.at(-1).onend();
  assert.deepEqual(states, ["reading", "paused", "reading", "idle", "reading", "done"]);
});

test("voice failures end playback without trying a different service", () => {
  const { reader, calls, states, synth } = setup([local, remote]);
  reader.read("copy", true, 0);
  calls[0].onerror();
  assert.equal(states.at(-1), "error");
  synth.speak = () => { throw new Error("unavailable"); };
  reader.read("copy", true, 0);
  assert.equal(states.at(-1), "error");
  assert.equal(calls.length, 1);
});
