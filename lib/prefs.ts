import { DEFAULTS, Settings } from "@/lib/gl/engine";
import { Mode, MODES } from "@/lib/media";

export type Prefs = { mode: Mode; all: Record<Mode, Settings>; speed: number; volume: number };
export const START: Prefs = { mode: "gameboy", all: DEFAULTS, speed: 1, volume: 1 };
const key = (id: string) => `polyplayer:prefs:${id}`;

export function readPrefs(id: string): Prefs | null {
  try {
    const p = JSON.parse(localStorage.getItem(key(id)) ?? "null");
    return p && p.mode in MODES ? { ...START, ...p, all: { ...DEFAULTS, ...p.all } } : null;
  } catch { return null; }
}
export function writePrefs(id: string, p: Prefs) {
  try { localStorage.setItem(key(id), JSON.stringify(p)); } catch { /* storage blocked or full */ }
}
