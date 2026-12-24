"use client";
import { useEffect, useState } from "react";

// What is ticked and in what order. Remembered in this browser only.
export function useChoices() {
  const [state, set] = useState<{ off: string[]; order: string[] }>({ off: [], order: [] });
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("polyplayer:list") ?? "null"); if (s?.off && s?.order) set(s); } catch { /* storage blocked */ }
  }, []);
  const update = (next: typeof state) => { set(next); try { localStorage.setItem("polyplayer:list", JSON.stringify(next)); } catch { /* storage blocked */ } };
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
      update({ ...state, order: [...state.order.filter(x => !list.includes(x)), ...list] });
    },
  };
}
export type Choices = ReturnType<typeof useChoices>;
