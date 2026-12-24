"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

// What is ticked and in what order. The owner's order is saved to the account; everything else stays in this browser.
export function useChoices(owner: boolean) {
  const store = owner ? "polyplayer:list" : "polyplayer:list:shared";
  const [state, set] = useState<{ off: string[]; order: string[] }>({ off: [], order: [] });
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(store) ?? "null"); if (s?.off && s?.order) set(s); } catch { /* storage blocked */ }
    if (owner) supabase().from("play_orders").select("ids").maybeSingle().then(({ data, error }) => {
      if (error) console.warn("Video order could not load:", error.message);
      else if (data) set(x => ({ ...x, order: data.ids }));
    });
  }, [owner, store]);
  const update = (next: typeof state) => { set(next); try { localStorage.setItem(store, JSON.stringify(next)); } catch { /* storage blocked */ } };
  const sort = (keys: string[]) => {
    const rank = (k: string) => { const i = state.order.indexOf(k); return i < 0 ? state.order.length + keys.indexOf(k) : i; };
    return [...keys].sort((a, b) => rank(a) - rank(b));
  };
  return {
    sort,
    has: (k: string) => !state.off.includes(k),
    toggle: (k: string) => update({ ...state, off: state.off.includes(k) ? state.off.filter(x => x !== k) : [...state.off, k] }),
    move: (keys: string[], k: string, d: number) => {
      const list = sort(keys), i = list.indexOf(k), j = i + d;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      const order = [...state.order.filter(x => !list.includes(x)), ...list];
      update({ ...state, order });
      if (owner) supabase().from("play_orders").upsert({ ids: order }).then(({ error }) => { if (error) alert(`Video order was not saved: ${error.message}`); });
    },
  };
}
export type Choices = ReturnType<typeof useChoices>;
