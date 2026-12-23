"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMedia } from "./MediaStore";
import { Mode, MODES } from "@/lib/media";
import { RetroCanvas } from "./RetroCanvas";
import { DEFAULTS, Settings } from "@/lib/gl/engine";

const SLIDERS = [["resolution", "Resolution", 80, 480, 8], ["pixel", "Pixel intensity", 1, 4, 0.25], ["color", "Color intensity", 0, 2, 0.05], ["brightness", "Brightness", -0.4, 0.4, 0.05], ["contrast", "Contrast", 0.5, 2, 0.05], ["dithering", "Dithering", 0, 1, 0.1]] as const;
const REPEAT = ["off", "all", "one"] as const;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function RetroPlayer({ startId }: { startId?: string }) {
  const { items, loading } = useMedia();
  const [id, setId] = useState(startId), [mode, setMode] = useState<Mode>("gameboy");
  const [playing, setPlaying] = useState(false), [time, setTime] = useState(0), [length, setLength] = useState(0);
  const [volume, setVolume] = useState(1), [speed, setSpeed] = useState(1);
  const [shuffle, setShuffle] = useState(false), [repeat, setRepeat] = useState<(typeof REPEAT)[number]>("off");
  const [all, setAll] = useState(DEFAULTS), [noGl, setNoGl] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);

  const order = useMemo(() => {
    const ids = items.map(x => x.id);
    if (shuffle) for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; }
    return ids;
  }, [items, shuffle]);
  const m = items.find(x => x.id === id) ?? items.find(x => x.id === order[0]);

  const go = (d: number) => {
    if (!m) return;
    setTime(0); setLength(0);
    setId(order[(order.indexOf(m.id) + d + order.length) % order.length]);
  };
  const ended = () => {
    if (!m) return;
    if (repeat === "one") { if (video.current) { video.current.currentTime = 0; video.current.play(); } return; }
    if (repeat === "off" && order.indexOf(m.id) === order.length - 1) return setPlaying(false);
    if (order.length === 1) { video.current?.play(); return; }
    go(1);
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return setPlaying(p => !p);
    if (v.paused) v.play().catch(() => setPlaying(false)); else { v.pause(); setPlaying(false); }
  };
  const seek = (t: number) => { if (video.current) video.current.currentTime = t; };
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : frame.current?.requestFullscreen?.());

  // Photos advance as a slideshow while playing.
  useEffect(() => {
    if (!playing || m?.type !== "photo") return;
    const t = setTimeout(ended, 5000);
    return () => clearTimeout(t);
  });
  useEffect(() => { if (video.current) { video.current.volume = volume; video.current.playbackRate = speed; if (video.current.readyState) setLength(video.current.duration); } }, [volume, speed, m?.id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input,select,button,a")) return;
      const actions: Record<string, () => void> = {
        " ": toggle, n: () => go(1), p: () => go(-1), f: full,
        ArrowRight: () => seek((video.current?.currentTime ?? 0) + 5), ArrowLeft: () => seek((video.current?.currentTime ?? 0) - 5),
        ArrowUp: () => setVolume(v => Math.min(1, v + 0.1)), ArrowDown: () => setVolume(v => Math.max(0, v - 0.1)),
      };
      if (actions[e.key]) { e.preventDefault(); actions[e.key](); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  if (loading) return <p>Loading your library…</p>;
  if (!m) return <p>Your playlist is empty. Add files to start playing.</p>;
  const isVideo = m.type === "video";
  const settings = all[mode];
  const change = (patch: Partial<Settings>) => setAll({ ...all, [mode]: { ...settings, ...patch } });
  const effect = !noGl && !!m.url;
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
      <section>
        <div ref={frame} className="flex flex-col rounded-2xl p-4" style={{ background: MODES[mode].bezel }}>
          <div className="relative grid h-[55vh] min-h-0 grow place-items-center bg-black text-white">
            {!m.url ? <p className="p-4 text-center">{m.name} could not be opened. Reload the page to try again.</p>
              : isVideo ? <video key={m.id} ref={video} crossOrigin="anonymous" src={m.url} playsInline autoPlay={playing} onClick={toggle} onEnded={ended}
                  onPlay={() => setPlaying(true)} onPause={e => { if (!e.currentTarget.ended) setPlaying(false); }} onTimeUpdate={e => { setTime(e.currentTarget.currentTime); setLength(e.currentTarget.duration || 0); }}
                  onLoadedMetadata={e => { const v = e.currentTarget; setLength(v.duration); v.volume = volume; v.playbackRate = speed; }}
                  className={`h-full min-h-0 w-full object-contain ${effect ? "opacity-0" : ""}`} />
              : <img key={m.id} ref={image} crossOrigin="anonymous" src={m.url} alt={m.name} className={`h-full min-h-0 w-full object-contain ${effect ? "opacity-0" : ""}`} />}
            {effect && <RetroCanvas source={() => video.current ?? image.current} settings={settings} mode={mode} onFail={() => setNoGl(true)} />}
          </div>
        </div>
        {isVideo && <div className="mt-2 flex items-center gap-2 text-sm">
          <span>{clock(time)}</span>
          <input aria-label="Seek" type="range" className="grow" min={0} max={length || 0} step={0.1} value={time} onChange={e => seek(+e.target.value)} />
          <span>{clock(length || 0)}</span>
        </div>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => go(-1)}>Previous</button>
          <button className="btn" onClick={toggle}>{playing ? "Pause" : "Play"}</button>
          <button className="btn" onClick={() => go(1)}>Next</button>
          <button className="btn" aria-pressed={shuffle} onClick={() => { setId(m.id); setShuffle(!shuffle); }}>Shuffle</button>
          <button className="btn" onClick={() => setRepeat(REPEAT[(REPEAT.indexOf(repeat) + 1) % 3])}>Repeat: {repeat}</button>
          <button className="btn" onClick={full}>Fullscreen</button>
          {isVideo && <>
            <label className="text-sm">Volume <input type="range" min={0} max={1} step={0.05} value={volume} onChange={e => setVolume(+e.target.value)} /></label>
            <label className="text-sm">Speed <select className="btn" value={speed} onChange={e => setSpeed(+e.target.value)}>{[0.5, 1, 1.25, 1.5, 2].map(x => <option key={x} value={x}>{x}x</option>)}</select></label>
          </>}
        </div>
        <p className="mt-2 text-sm">Keys: Space play or pause, arrows seek and volume, N next, P previous, F fullscreen.</p>
        <h2 className="mt-4 font-bold">Playlist</h2>
        <ul>{items.map(x => <li key={x.id}><button aria-current={x.id === m.id} className={`break-all text-left ${x.id === m.id ? "font-bold text-berry" : ""}`} onClick={() => { setTime(0); setLength(0); setId(x.id); }}>{x.name}</button></li>)}</ul>
      </section>
      <aside>
        <h2 className="font-pixel mb-2">Style</h2>
        <div className="flex flex-wrap gap-2">{(Object.keys(MODES) as Mode[]).map(k => <button key={k} className="btn" aria-pressed={mode === k} onClick={() => setMode(k)}>{MODES[k].label}</button>)}</div>
        <p className="my-2 text-sm">{noGl ? "Effects are unavailable in this browser, so the original is shown. Reload to retry." : "Your original file is not changed."}</p>
        <>
          {mode === "rpg16" && <label className="block text-sm">Palette <select className="btn" value={settings.palette} onChange={e => change({ palette: +e.target.value })}>{["Vivid", "Warm", "Cool"].map((n, v) => <option key={n} value={v}>{n}</option>)}</select></label>}
          {SLIDERS.map(([key, label, min, max, step]) => <label key={key} className="block text-sm">{label}
            <input type="range" className="w-full" min={min} max={max} step={step} value={settings[key]} onChange={e => change({ [key]: +e.target.value })} /></label>)}
          <button className="btn mt-2" onClick={() => change(DEFAULTS[mode])}>Reset</button>
        </>
      </aside>
    </div>
  );
}
