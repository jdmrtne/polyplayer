import { DEFAULTS } from "@/lib/gl/engine";
import { Prefs, START, readPrefs, writePrefs } from "@/lib/prefs";
import { supabase } from "@/lib/supabase/client";

const timers = new Map<string, ReturnType<typeof setTimeout>>();

// Waits for a slider to settle before writing to the account.
export function savePrefs(id: string, p: Prefs) {
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(async () => {
    const { error } = await supabase().from("player_prefs").upsert({ media_id: id, prefs: p });
    if (error) console.warn("Player settings were not saved:", error.message);
  }, 600));
}

// The account wins. Settings that only exist in this browser are copied up once.
export async function loadPrefs(ids: string[]) {
  const { data, error } = await supabase().from("player_prefs").select("media_id, prefs");
  if (error) return error.message;
  const saved = new Map(data.map(r => [r.media_id as string, r.prefs as Prefs]));
  for (const id of ids) {
    const theirs = saved.get(id), mine = readPrefs(id);
    if (theirs) writePrefs(id, { ...START, ...theirs, all: { ...DEFAULTS, ...theirs.all } });
    else if (mine) savePrefs(id, mine);
  }
  return "";
}
