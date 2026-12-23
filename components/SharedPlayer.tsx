"use client";
import { useState } from "react";
import { Ctx } from "./MediaStore";
import { RetroPlayer } from "./RetroPlayer";
import { Media } from "@/lib/media";
import { Prefs, readPrefs, writePrefs } from "@/lib/prefs";

export function SharedPlayer({ items, prefs }: { items: Media[]; prefs: Record<string, Prefs> }) {
  // Start with the owner's filters, keeping anything this viewer already changed.
  useState(() => { for (const [id, p] of Object.entries(prefs)) if (!readPrefs(id)) writePrefs(id, p); });
  return (
    <Ctx.Provider value={{ items, uploads: [], loading: false, error: "", add: async () => {}, remove: async () => {} }}>
      <RetroPlayer />
    </Ctx.Provider>
  );
}
