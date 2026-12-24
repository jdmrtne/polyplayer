"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export type ListState = { order: string[]; off: string[]; shuffle: boolean; repeat: "off" | "all" | "one"; muted: boolean };
const EMPTY: ListState = { order: [], off: [], shuffle: false, repeat: "off", muted: false };

// The owner's playlist and playback settings are saved to the account.
// A viewer starts from them on every visit, and nothing the viewer changes is saved.
export function useChoices(owner: boolean, initial?: Partial<ListState>) {
  const [state, set] = useState<ListState>({ ...EMPTY, ...initial });
  const latest = useRef(state), loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  latest.current = state;
  useEffect(() => {
    if (!owner) return;
    supabase().from("play_orders").select("ids, settings").maybeSingle().then(({ data, error }) => {
      if (error) return console.warn("Player settings could not load:", error.message); // never save over what didn't load
      loaded.current = true;
      if (data) set({ ...EMPTY, ...data.settings, order: data.ids });
    });
  }, [owner]);
  const update = (patch: Partial<ListState>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next; set(next);
    if (!owner || !loaded.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const { order, ...settings } = next;
      supabase().from("play_orders").upsert({ ids: order, settings }).then(({ error }) => { if (error) alert(`Player settings were not saved: ${error.message}`); });
    }, 600);
  };
  const sort = (keys: string[]) => {
    const rank = (k: string) => { const i = state.order.indexOf(k); return i < 0 ? state.order.length + keys.indexOf(k) : i; };
    return [...keys].sort((a, b) => rank(a) - rank(b));
  };
  return {
    sort, update,
    shuffle: state.shuffle, repeat: state.repeat, muted: state.muted,
    has: (k: string) => !state.off.includes(k),
    toggle: (k: string) => update({ off: state.off.includes(k) ? state.off.filter(x => x !== k) : [...state.off, k] }),
    // Puts k where "target" is now.
    place: (keys: string[], k: string, target: string) => {
      const list = sort(keys), from = list.indexOf(k), to = list.indexOf(target);
      if (from < 0 || to < 0 || from === to) return;
      list.splice(from, 1); list.splice(to, 0, k);
      update({ order: [...state.order.filter(x => !list.includes(x)), ...list] });
    },
  };
}
export type Choices = ReturnType<typeof useChoices>;
