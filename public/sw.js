// Pages and memories always come from the network. Only a small offline notice is shown without it.
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<meta name="viewport" content="width=device-width"><p style="font:700 1.1rem system-ui;text-align:center;margin-top:40vh">♡ You are offline. Connect and reload.</p>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
