"use client";
import { useState } from "react";
import { Ctx } from "./MediaStore";
import { RetroPlayer } from "./RetroPlayer";
import { Media } from "@/lib/media";
import { Prefs, START, readPrefs, writePrefs } from "@/lib/prefs";

export function SharedPlayer({ items, prefs }: { items: Media[]; prefs: Record<string, Prefs> }) {
  // Player settings are always the owner's. The viewer only keeps their own style choice.
  useState(() => {
    for (const { id } of items) {
      const theirs = prefs[id] ?? START;
      writePrefs(id, { ...(readPrefs(id) ?? theirs), all: { ...START.all, ...theirs.all } });
    }
  });
  return (
    <Ctx.Provider value={{ items, uploads: [], loading: false, error: "", add: async () => {}, remove: async () => {} }}>
      <div className="shared-view"><RetroPlayer shared /></div>
    </Ctx.Provider>
  );
}
