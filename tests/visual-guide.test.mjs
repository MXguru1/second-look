import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stepsFor } from "../sites/second-look/visual-steps.js";

const read = name => readFileSync(new URL("../sites/second-look/" + name, import.meta.url), "utf8");

test("visual guides are optional, beside each task and outside the opening choices", () => {
  for (const [page, topic, target] of [["index", "bills", "trusted"], ["message", "copy", "words"],
    ["incident", "file", "save-file"], ["incident", "report", "download"]]) {
    const html = read(page + ".html");
    assert.match(html, /src="\.\/visual-guide\.js"/);
    assert.match(html, /href="\.\/visual-guide\.css"/);
    assert.match(html, new RegExp('<button type="button"[^>]*data-lesson="' + topic + '"[^>]*hidden>Show me[^<]+</button>[\\s\\S]*id="' + target + '"'));
  }
  assert.doesNotMatch(read("index.html").split('<details id="more-help">')[0], /data-lesson/);
  assert.doesNotMatch(read("visual-guide.js"), /localStorage|sessionStorage|clipboard|fetch\(|\.value\b|\.click\(|location\.|dataLayer/);
});

test("phone and mouse lessons show selection, copying, switching back and pasting", () => {
  for (const phone of [true, false]) {
    for (const task of ["copy", "bills"]) {
      const steps = stepsFor(task, phone);
      const captions = steps.flat().join(" ");
      assert.match(captions, phone ? /hold.*drag.*Copy.*Second Look.*Paste/i : /drag.*right-click.*Copy.*Second Look.*Paste/i);
      assert.match(captions, /private|passwords|codes/);
      assert.match(captions, task === "copy" ? /What did they say/ : /old bill.*new message/);
      assert.equal(steps.at(-1)[0], "pasted");
    }
  }
});

test("the file and report lessons follow the actual save controls and explain the difference", () => {
  for (const phone of [true, false]) {
    const file = stepsFor("file", phone).flat().join(" ");
    const report = stepsFor("report", phone).flat().join(" ");
    assert.match(file, /Add to timeline.*Save encrypted file.*15.*Download encrypted copy.*\.slf.*Open encrypted file/);
    assert.match(report, /review.*Save text file.*second-look-report\.txt/i);
    assert.match(report, /anyone|unencrypted|plain text/i);
    for (const lesson of [file, report]) assert.match(lesson, /private.*Downloads/);
  }
});

test("message checker offers help before asking how many messages to check", () => {
  const checker = read("message.html").split('<fieldset class="mode">')[0];
  assert.match(checker, /<h1>Check a message<\/h1>/);
  assert.match(checker, /href="tel:000"[\s\S]*Call your bank now[\s\S]*data-lesson="copy"/);
  assert.match(checker, /href="\.\/remember\.html">[^<]*without typing/i);
  assert.match(checker, /href="\.\/on-my-own\.html"/);
});
