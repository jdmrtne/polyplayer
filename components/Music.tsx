"use client";
import { RefObject, useEffect, useRef, useState } from "react";
import { EMPTY, songsOf } from "@/lib/gift";
import { BUCKET } from "@/lib/media";
import { supabase } from "@/lib/supabase/client";
import { applyVolume } from "@/lib/volume";
import type { Choices } from "@/lib/playlist";

export type Music = { names: string[]; current: number; on: boolean; volume: number; setVolume: (v: number) => void; set: (on: boolean, i?: number) => void; audio: RefObject<HTMLAudioElement | null> };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const queueOf = (names: string[], list: Choices) => list.sort(names.map((_, i) => `song:${i}`)).filter(list.has).map(k => +k.slice(5));

// The signed-in owner's songs from the gift page, playable in their own player.
export function useOwnSongs(owner: boolean, list: Choices, volume: number, setVolume: (v: number) => void) {
  const [songs, setSongs] = useState<{ name: string; url: string }[]>([]);
  const [current, setCurrent] = useState(0), [on, setOn] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (!owner) return;
    (async () => {
      const { data } = await supabase().from("gifts").select("data").maybeSingle();
      if (!data) return;
      const found = await Promise.all(songsOf({ ...EMPTY, ...data.data }).map(async s =>
        ({ name: s.name, url: (await supabase().storage.from(BUCKET).createSignedUrl(s.path, 21600)).data?.signedUrl ?? "" })));
      setSongs(found.filter(s => s.url));
    })();
  }, [owner]);
  const src = songs[current]?.url;
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    applyVolume(a, volume);
    if (on) a.play().catch(() => setOn(false)); else a.pause();
  }, [on, src, volume]);
  const names = songs.map(s => s.name);
  const ended = () => {
    const q = queueOf(names, list), next = q[(q.indexOf(current) + 1) % q.length] ?? current;
    if (next === current) audio.current?.play(); else setCurrent(next);
  };
  const music: Music = { names, current, on, volume, setVolume, audio, set: (play, i) => { if (i !== undefined) setCurrent(i); setOn(play); } };
  const element = src ? <audio ref={audio} crossOrigin="anonymous" src={src} onEnded={ended} /> : null;
  return { music, element };
}

// Now playing: previous, play/pause, next, seek, volume and loop.
export function MusicPanel({ music, list }: { music: Music; list: Choices }) {
  const [time, setTime] = useState(0), [length, setLength] = useState(0), [loop, setLoop] = useState(false);
  useEffect(() => {
    const read = () => { const a = music.audio.current; if (a) { setTime(a.currentTime); setLength(a.duration || 0); setLoop(a.loop); } };
    read();
    const t = setInterval(read, 250);
    return () => clearInterval(t);
  }, [music.audio]);
  const q = queueOf(music.names, list);
  const step = (d: number) => { if (q.length) music.set(true, q[(q.indexOf(music.current) + d + q.length) % q.length]); };
  return (
    <div className="grid gap-2 p-2 text-sm font-bold">
      <p className="truncate text-center">♫ {music.names[music.current]}</p>
      <div className="flex items-center gap-2"><span>{clock(time)}</span>
        <input aria-label="Seek song" type="range" className="h-8 min-w-0 grow" min={0} max={length} step={0.1} value={time} onChange={e => { const a = music.audio.current; if (a) { a.currentTime = +e.target.value; setTime(a.currentTime); } }} />
        <span>{clock(length)}</span></div>
      <div className="grid grid-cols-4 gap-2">
        <button className="btn" aria-label="Previous song" onClick={() => step(-1)}>⏮︎</button>
        <button className="btn btn-main" onClick={() => music.set(!music.on)}>{music.on ? "Pause" : "Play"}</button>
        <button className="btn" aria-label="Next song" onClick={() => step(1)}>⏭︎</button>
        <button className="btn" aria-pressed={loop} onClick={() => { const a = music.audio.current; if (a) { a.loop = !a.loop; setLoop(a.loop); } }}>Loop</button>
      </div>
      <label className="flex items-center gap-2">Volume<input type="range" className="h-8 min-w-0 grow" min={0} max={1} step={0.05} value={music.volume} onChange={e => music.setVolume(+e.target.value)} /></label>
    </div>
  );
}
