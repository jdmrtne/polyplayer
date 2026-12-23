export type Media = { id: string; name: string; type: "photo" | "video"; mime: string; size: number; added: string; url?: string; path: string };
export type Mode = "gameboy" | "rpg16" | "n64";
export const MODES: Record<Mode, { label: string; bezel: string }> = {
  gameboy: { label: "Game Boy", bezel: "#8bac0f" },
  rpg16: { label: "16-bit RPG", bezel: "#4b3b8f" },
  n64: { label: "N64", bezel: "#3b4048" },
};
export const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
export const BUCKET = "polyplayer-media";
export const MAX_BYTES = 52428800;
export const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm" };
