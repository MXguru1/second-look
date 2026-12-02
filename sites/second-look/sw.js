// Holds one shared message in memory until the desk page asks for it.
// This file does not request anything from the network.

let pendingShare = "";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/share-target") return;
  event.respondWith((async () => {
    const form = await event.request.formData();
    const parts = [form.get("title"), form.get("text"), form.get("url")]
      .filter((value) => typeof value === "string" && value.trim() !== "");
    pendingShare = parts.join("\n").slice(0, 20000);
    return Response.redirect("/#shared", 303);
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "claim-share" || !event.ports[0]) return;
  const text = pendingShare;
  pendingShare = "";
  event.ports[0].postMessage({ text });
});
