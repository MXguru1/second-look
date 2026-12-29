import { stepsFor } from "./visual-steps.js";

export function guideReader(synth, Line, update) {
  let current = null;
  let paused = false;

  function voice() {
    if (!synth || !Line) return null;
    try {
      const english = synth.getVoices().filter(v => v.localService === true && /^en(-|$)/i.test(v.lang));
      return english.find(v => /^en-AU$/i.test(v.lang)) || english[0];
    } catch {
      return null;
    }
  }

  function stop() {
    if (!current) return;
    current = null;
    synth.cancel();
    if (paused) synth.resume();
    paused = false;
    update("idle");
  }

  function togglePause() {
    if (!current) return;
    if (paused) synth.resume();
    else synth.pause();
    paused = !paused;
    update(paused ? "paused" : "reading");
  }

  function read(task, phone, index) {
    stop();
    const selected = voice();
    if (!selected) return update("error");
    // Only fixed captions are eligible. Never read text from the page or its fields.
    const [, title, words] = stepsFor(task, phone)[index];
    try {
      const line = new Line(title + ". " + words);
      line.voice = selected;
      line.lang = selected.lang;
      line.rate = 0.85;
      const finish = state => {
        if (line !== current) return;
        current = null;
        paused = false;
        update(state);
      };
      line.onend = () => finish("done");
      line.onerror = () => finish("error");
      current = line;
      update("reading");
      synth.speak(line);
    } catch {
      current = null;
      update("error");
    }
  }

  return { available: () => Boolean(voice()), read, togglePause, stop };
}
