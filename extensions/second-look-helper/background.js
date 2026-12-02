// Opens the desk with the highlighted text in the address fragment.
// The fragment is not sent to the server. Replace the origin when the desk is hosted.

const DESK_ORIGIN = "https://sovereign-second-look.netlify.app/";
const MAX_CHARS = 20000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "second-look-check",
    title: "Check with Second Look",
    contexts: ["selection"],
  });
});

function openSecondLook(text) {
  const clean = String(text || "").trim().slice(0, MAX_CHARS);
  if (!clean) return;
  chrome.tabs.create({ url: `${DESK_ORIGIN}#msg=${encodeURIComponent(clean)}` });
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === "second-look-check" && info.selectionText) {
    openSecondLook(info.selectionText);
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "check-selection") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => window.getSelection()?.toString() || "",
  });
  openSecondLook(results?.[0]?.result || "");
});
