// Each picture has a spoken-language instruction that also works on its own.
export function stepsFor(task, phone) {
  const choose = phone ? "Tap" : "Click";
  const where = phone ? "Check Downloads in your browser or Files app." : "Check Downloads in your browser or the folder you chose.";
  const folder = ["folder", "Choose a private place",
    "If asked, pick a private folder outside cloud storage, then Save or Download. It may save automatically."];
  if (task === "file") return [
    ["entry", "Finish your note", choose + " “Add to timeline” when your entry is ready."],
    ["save", "Keep your entries", choose + " “Save encrypted file”. This protects a copy of all your entries with a password."],
    ["phrase", "Make a passphrase", "Use a new password of at least 15 characters. Type it twice. Keep it separately. There’s no reset."],
    ["download", "Start the download", choose + " “Download encrypted copy”. Keep this page open until you find the file."],
    folder,
    ["saved", "Find your file", where + " Look for a name starting with second-look- and ending in .slf."],
    ["open", "Come back later", "Use “Open encrypted file” on My incident. Choose your file and enter your passphrase. Save a new copy after changes."]
  ];
  if (task === "report") return [
    ["review", "Review the report", "Read every line. Anyone with this file can read it. Tick the review box only when you’re ready."],
    ["report", "Save a readable copy", choose + " “Save text file”. This report can’t reopen your timeline."],
    folder,
    ["saved", "Find your report", where + " Look for second-look-report.txt. Keep the report private."]
  ];

  const bills = task === "bills";
  const box = bills ? "the old bill box" : "“What did they say?”";
  const select = phone ? [
    ["hold", "Touch and hold", "Leave this page open. In the message, hold a finger on a plain word. Avoid links."],
    ["select", "Choose a few words", "If handles appear, drag them over the words. Skip messages that include private details."]
  ] : [
    ["select", "Choose a few words", "In the message, hold the left mouse button and drag across plain words. Let go. Avoid links."],
    ["menu", "Open the menu", "Right-click the shaded words. That means pressing the right mouse button once."]
  ];
  return [
    ...select,
    ["copy", choose + " Copy", "Copy keeps words ready to use. Leave out names, account numbers, passwords and codes."],
    ["return", "Go back to Second Look", phone ? "Go back to the app where you opened Second Look. Leave your message as it is." :
      "Choose the tab or window where you left this page."],
    ["box", "Find the empty box", (phone ? "Touch and hold inside " : "Right-click inside ") + box + ". A little menu should appear."],
    ["paste", choose + " Paste", "Paste puts the words you copied into the box. Your original message stays where it was."],
    ["pasted", "Check the words", bills ? "Put the old bill in the first box and the new message in the second. Leave out private details." :
      "If the words look right, choose “Check the wording”. Close this guide when you’re ready to try."]
  ];
}
