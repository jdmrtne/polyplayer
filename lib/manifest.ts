export const manifest = (start: string) => Response.json({
  name: "POLYPLAYER", short_name: "POLYPLAYER", id: start, start_url: start, scope: "/", display: "standalone",
  background_color: "#FFF9F5", theme_color: "#FCE4EC",
  icons: [192, 512].map(s => ({ src: `/pwa/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any" })),
}, { headers: { "Content-Type": "application/manifest+json" } });
