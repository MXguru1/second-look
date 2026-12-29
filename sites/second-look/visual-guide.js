import { stepsFor } from "./visual-steps.js";
import { guideReader } from "./guide-reader.js";

const panel = document.createElement("dialog");
panel.className = "walkthrough";
panel.setAttribute("aria-labelledby", "walk-title");
panel.innerHTML = `
  <div class="walk-head"><h2 id="walk-title"></h2><button type="button" class="exit">Close ×</button></div>
  <div class="devices" role="group" aria-label="Which picture would help?">
    <button type="button">Phone or tablet</button><button type="button">Computer</button>
  </div>
  <div class="picture" aria-hidden="true"></div>
  <div class="voice" hidden>
    <button type="button" class="read">Read this to me</button>
    <button type="button" class="stop" hidden>Stop reading</button>
  </div>
  <div role="status" class="voice-error"></div>
  <div aria-live="polite" aria-atomic="true">
    <div class="count"></div>
    <h3></h3><p class="instruction"></p>
  </div>
  <div class="controls">
    <button type="button" class="back">Back</button>
    <button type="button" class="play" autofocus>Play slowly</button>
    <button type="button" class="next">Next</button>
  </div>
  <p class="example">Example only. Nothing is copied or saved.</p>`;
const find = selector => panel.querySelector(selector);
const picture = find(".picture");
const play = find(".play");
const devices = panel.querySelectorAll(".devices button");
let task, steps, position, phone;
const playing = () => panel.classList.contains("playing");
const last = () => position === steps.length - 1;

const read = find(".read");
const stop = find(".stop");
const reader = guideReader(window.speechSynthesis, window.SpeechSynthesisUtterance, state => {
  const active = state === "reading" || state === "paused";
  stop.hidden = !active;
  read.textContent = { reading: "Pause voice", paused: "Resume voice", done: "Repeat that" }[state] || "Read this to me";
  find(".voice-error").textContent = state === "error" ? "Voice unavailable. You can still use Next." : "";
  // Animate one illustration without starting the automatic step timer.
  panel.classList.toggle("timed", active);
  panel.classList.toggle("playing", state === "reading");
  panel.classList.toggle("narrating", active);
});
function checkVoice() {
  if (!panel.open) return;
  const available = reader.available();
  if (!available) reader.stop();
  find(".voice").hidden = !available;
}
window.speechSynthesis?.addEventListener("voiceschanged", checkVoice);
read.onclick = () => {
  if (!stop.hidden) return reader.togglePause();
  show(position);
  reader.read(task, phone, position);
};
stop.onclick = () => {
  reader.stop();
  read.focus();
};

// The pictures use fixed examples only. They have no form fields or live buttons.
function messagePicture(scene) {
  const box = ["box", "paste", "pasted"].includes(scene);
  const label = task === "bills" ? "Old bill" : "What did they say?";
  const menu = ["menu","copy","box","paste"].includes(scene);
  return `<div class="mock-title">${box ? label : "Your message"}</div>
    <div class="bubble"><span>Lunch at noon</span></div>
    ${menu ? '<div class="popup">' + (box ? "Paste" : "Copy") + '</div>' : ""}`;
}

function filePicture(scene) {
  const name = task === "file" ? "second-look-….slf" : "second-look-report.txt";
  const buttons = {
    entry: "Add to timeline", save: "Save encrypted file", download: "Download encrypted copy",
    open: "Open encrypted file", report: "Save text file", folder: "Save"
  };
  const title = { folder: "My private folder", saved: "Downloads", review: "My report", report: "My report",
    download: "Save an encrypted copy", phrase: "Save an encrypted copy" };
  const fields = {
    entry: "What happened?", save: "Timeline · 1 entry", open: "My entries", folder: name, saved: name,
    review: "I’ve reviewed every line", report: "I’ve reviewed every line",
    phrase: "Passphrase", download: "Repeat passphrase"
  };
  return `<div class="mock-title">${title[scene] || "My incident"}</div>
    <div class="file-row">${fields[scene]}</div>
    ${scene === "phrase" ? '<div class="dots">•••••••••••••••</div>' : ""}
    ${buttons[scene] ? '<div class="mock-button">' + buttons[scene] + '</div>' : ""}`;
}

function illustrate(scene) {
  const graphic = scene === "return"
    ? '<div class="mock-title">Open pages</div><div class="tabs"><span>Message</span><b>Second Look</b></div>'
    : ["file","report"].includes(task) ? filePicture(scene) : messagePicture(scene);
  const pointer = phone
    ? '<path d="M10 26V6a4 4 0 0 1 8 0v13q5-5 9 0 5-3 8 2 6-1 6 6v7q0 6-5 13H14L2 30q-1-7 5-5l6 6"/>'
    : '<path d="M3 3v34l9-8 7 15 7-3-7-15h13z"/>';
  picture.dataset.scene = scene;
  picture.innerHTML = `<div class="screen">${graphic}
      <div class="point"><svg viewBox="0 0 44 50">${pointer}</svg></div>
    </div><div class="elapsed"></div>`;
}

function pause() {
  panel.classList.remove("playing");
  play.textContent = "Resume";
}

function show(index, run = false) {
  reader.stop();
  read.textContent = "Read this to me";
  find(".voice-error").textContent = "";
  position = index;
  const [scene, title, words] = steps[index];
  find(".count").textContent = "Step " + (index + 1) + " of " + steps.length;
  find("h3").textContent = title;
  find(".instruction").textContent = words;
  find(".back").disabled = !index;
  find(".next").disabled = last();
  panel.classList.toggle("playing", run);
  panel.classList.toggle("timed", run);
  play.textContent = run ? "Pause" : last() ? "Replay" : "Play slowly";
  illustrate(scene);
}

function chooseDevice(touch) {
  phone = touch;
  devices[0].setAttribute("aria-pressed", String(phone));
  devices[1].setAttribute("aria-pressed", String(!phone));
  picture.classList.toggle("touch", phone);
  steps = stepsFor(task, phone);
  show(0);
}

play.onclick = () => {
  reader.stop();
  if (playing()) pause();
  else if (panel.classList.contains("timed")) {
    panel.classList.add("playing");
    play.textContent = "Pause";
  } else show(last() ? 0 : position, true);
};
picture.addEventListener("animationend", event => {
  if (event.animationName !== "walk-clock" || !panel.open || !playing() || !stop.hidden) return;
  if (last()) show(position);
  else show(position + 1, true);
});
find(".back").onclick = () => show(position - 1);
find(".next").onclick = () => show(position + 1);
devices[0].onclick = () => chooseDevice(true);
devices[1].onclick = () => chooseDevice(false);
find(".exit").onclick = () => panel.close();
panel.onclose = () => {
  reader.stop();
  pause();
  picture.replaceChildren();
};
function suspend() {
  reader.stop();
  if (panel.open && playing()) pause();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); });
window.addEventListener("pagehide", suspend);

if (panel.showModal) {
  document.body.append(panel);
  for (const trigger of document.querySelectorAll("[data-lesson]")) {
    trigger.hidden = false;
    trigger.onclick = () => {
      task = trigger.dataset.lesson;
      find("#walk-title").textContent = { copy: "Copy and paste", bills: "Copy and paste",
        file: "Save my entries", report: "Save my report" }[task];
      chooseDevice(matchMedia("(pointer: coarse)").matches);
      panel.showModal();
      checkVoice();
      panel.scrollTop = 0;
    };
  }
}
