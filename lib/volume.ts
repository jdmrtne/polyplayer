"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export type Volumes = { video: number; music: number };
export const VOLUMES: Volumes = { video: 1, music: 0.35 };

let ctx: AudioContext | undefined, fixed: boolean | undefined;
const gains = new WeakMap<HTMLMediaElement, GainNode>();

// iPhone and iPad Safari ignore element.volume, so only there the sound goes through a Web Audio gain.
export function applyVolume(el: HTMLMediaElement, v: number) {
  if (fixed === undefined) { const probe = new Audio(); probe.volume = 0.5; fixed = probe.volume !== 0.5; }
  if (!fixed) { el.volume = v; return; }
  if (!ctx) {
    ctx = new AudioContext();
    // keeps sound on when the ring switch is set to silent, where supported
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    const wake = () => { if (ctx && ctx.state !== "running") ctx.resume(); };
    document.addEventListener("touchend", wake, true);
    document.addEventListener("click", wake, true);
  }
  let gain = gains.get(el);
  if (!gain) {
    gain = ctx.createGain();
    ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
    gains.set(el, gain);
  }
  gain.gain.value = v;
}

// One pair of volumes per account. A viewer starts from the owner's and nothing they change is saved.
export function useVolumes(initial: Partial<Volumes> | undefined, owner: boolean) {
  const [volumes, set] = useState<Volumes>({ ...VOLUMES, ...initial });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (owner) supabase().auth.getUser().then(r => set(x => ({ ...x, ...r.data.user?.user_metadata?.volumes })));
  }, [owner]);
  const change = (patch: Partial<Volumes>) => {
    const next = { ...volumes, ...patch };
    set(next);
    if (!owner) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => supabase().auth.updateUser({ data: { volumes: next } }), 600);
  };
  return [volumes, change] as const;
}
