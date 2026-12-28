import { setConcerns } from "./circle-page.js";
import { inspectConversation, inspectMessage, safetyContext } from "./recognition-v2.js";


const words = document.querySelector("#words");
const result = document.querySelector("#result");
const list = document.querySelector("#signals");
const summary = document.querySelector("#summary");
const status = document.querySelector("#status");
const sample = document.querySelector("#sample");
const thread = document.querySelector("#thread");
const overview = document.querySelector("#overview");
const check = document.querySelector("#check");

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

const back = document.querySelector("#return-finding");

function locate(hit, button) {
  const { start, end } = hit.source;
  if (words.value.slice(start, end) !== hit.quote) {
    invalidate();
    status.textContent = "The message changed. Check the wording again.";
    return;
  }
  back.hidden = false;
  back.onclick = () => {
    back.hidden = true;
    button.focus();
    button.scrollIntoView({ block: "center" });
  };
  words.focus();
  words.setSelectionRange(start, end);
  words.scrollIntoView({ block: "center" });
}

function addFinding(item, hit, heading) {
  const panel = document.createElement("div");
  panel.className = "finding";
  const origin = thread.checked ? "Message " + hit.source.message : "Your message";
  const evidence = element("p", origin + " · ");
  evidence.append(element("q", hit.quote));
  const show = element("button", "Show in original");
  show.type = "button";
  show.setAttribute("aria-label", "Show " + hit.quote + " in " + origin.toLowerCase());
  show.addEventListener("click", () => locate(hit, show));

  const context = document.createElement("details");
  const reasons = document.createElement("dl");
  reasons.append(element("dt", "Why it matters"), element("dd", hit.why),
    element("dt", "Another possible explanation"), element("dd", hit.alternative),
    element("dt", "What still needs checking"), element("dd", hit.unknown));
  context.append(element("summary", "Why this came up"), reasons);
  panel.append(element(heading, hit.title), evidence, show, element("strong", hit.action), context);
  item.append(panel);
}

function reference(number) {
  const link = element("a", "Message " + number);
  link.href = "#line-" + number;
  return link;
}

function renderTimeline(report) {
  const { links, repeats, action, timeline } = report;
  summary.textContent = links.length ? "What changed across messages"
    : repeats.length ? "Wording that came up again"
    : action ? "Phrases worth checking" : "No listed phrases found. Verify financial or account requests independently.";
  if (action) overview.append(element("aside", action));
  if (links.length) {
    overview.append(element("p", "These phrases appeared in this order. They may be unrelated. Verify financial or account requests independently."));
    links.forEach(({ from, to, before, after }) => {
      const row = document.createElement("p");
      row.append(reference(from), " · " + before + " → ", reference(to), " · " + after);
      overview.append(row);
    });
  }
  for (const repeat of repeats) {
    overview.append(element("p", repeat.title + " appeared in messages " + repeat.positions.join(", ") + "."));
  }
  overview.append(element("h3", "Message timeline"));
  for (const { number, hits } of timeline) {
    const item = document.createElement("li");
    item.id = "line-" + number;
    item.tabIndex = -1;
    item.append(element("h3", "Message " + number));
    if (!hits.length) {
      item.className = "quiet";
      item.append(element("p", "No listed phrase matched."));
    }
    hits.forEach(hit => addFinding(item, hit, "h4"));
    list.append(item);
  }
}

function invalidate() {
  document.querySelector("#clarification").dispatchEvent(new Event("check-reset"));
  back.hidden = true;
  back.onclick = null;
  setConcerns([]);
  result.hidden = true;
  document.querySelector("#urgent-help").hidden = true;
  summary.textContent = "";
  overview.replaceChildren();
  list.replaceChildren();
  status.textContent = "";
  sample.disabled = words.value.length > 0;
}

function setMode() {
  invalidate();
  document.querySelector("#instructions").hidden = !thread.checked;
  check.textContent = thread.checked ? "Check the conversation" : "Check the wording";
  list.classList.toggle("timeline", thread.checked);
  words.rows = thread.checked ? 7 : 5;
}

function clearMessage() {
  words.value = "";
  invalidate();
}

words.addEventListener("input", invalidate);
window.addEventListener("pagehide", clearMessage);
document.querySelector(".mode").addEventListener("change", setMode);
document.querySelector("#clear").addEventListener("click", () => {
  clearMessage();
  words.focus();
});
sample.addEventListener("click", () => {
  words.value = thread.checked
    ? ["It was lovely talking to you.", "Keep this between us.", "If you loved me you would help.",
       "Please send me money right away.", "I need the money today."].join("\n")
    : "Hi Mum, this is my new number. Please buy gift cards right away. Keep this between us.";
  invalidate();
  status.textContent = "Fictional example. Choose " + check.textContent + " to see what stands out.";
  words.focus();
});

function renderSingle() {
  const hits = inspectMessage(words.value);
  setConcerns(hits);
  summary.textContent = hits.length
    ? "What to check before sharing details or money"
    : "No listed phrases found. Verify financial or account requests independently.";
  for (const hit of hits) {
    const item = document.createElement("li");
    addFinding(item, hit, "h3");
    list.append(item);
  }
}

document.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  invalidate();
  if (!words.value.trim() || words.value.length > 12000) {
    status.textContent = "Enter a short excerpt of up to 12,000 characters.";
    words.focus();
    return;
  }
  if (thread.checked) {
    const report = inspectConversation(words.value);
    if (report.error) {
      status.textContent = report.error;
      words.focus();
      return;
    }
    setConcerns(report.timeline.flatMap(row => row.hits));
    renderTimeline(report);
  } else {
    renderSingle();
  }
  if (safetyContext(words.value)) {
    summary.textContent = "If there is immediate danger, get help first";
    document.querySelector("#urgent-help").hidden = false;
  }
  document.querySelector("#wording-title").hidden = !list.childElementCount;
  result.hidden = false;
  summary.focus();
  summary.scrollIntoView({block: "start"});
});

thread.checked = new URLSearchParams(location.search).get("view") === "conversation";
check.disabled = false;
document.querySelector("#clear").disabled = false;
clearMessage();
setMode();
