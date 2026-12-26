"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, Pixel } from "./Pixel";
import { Thumb } from "./Thumb";
import { useMedia } from "./MediaStore";
import { Mode, MODES } from "@/lib/media";
import { RetroCanvas } from "./RetroCanvas";
import { DEFAULTS, Settings } from "@/lib/gl/engine";
import { Prefs, START, readPrefs, writePrefs } from "@/lib/prefs";
import { applyVolume, useVolumes, Volumes } from "@/lib/volume";
import { Choices, useChoices } from "@/lib/playlist";
import { Advance, Bits, ColorCase, Pad, RefCase } from "@/components/GameBoy";
import { burst } from "@/lib/hearts";
import { Music, MusicPanel, useOwnSongs } from "@/components/Music";
import { savePrefs } from "@/lib/prefs-sync";

const SLIDERS = [["resolution", "Resolution", 80, 480, 8], ["pixel", "Pixel intensity", 1, 4, 0.25], ["color", "Color intensity", 0, 2, 0.05], ["brightness", "Brightness", -0.4, 0.4, 0.05], ["contrast", "Contrast", 0.5, 2, 0.05], ["dithering", "Dithering", 0, 1, 0.1]] as const;
const REPEAT = ["off", "all", "one"] as const;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function RetroPlayer({ startId, shared, captions, extras, overlay, onEnd, onLetter, music: given, volumes, choices }: { startId?: string; shared?: boolean; captions?: Record<string, string>; extras?: React.ReactNode; overlay?: React.ReactNode; onEnd?: () => void; onLetter?: () => void; choices?: Choices; volumes?: Partial<Volumes>; music?: Music }) {
  const [tab, setTab] = useState<"video" | "music">("video");
  const { items, loading } = useMedia();
  const [id, setId] = useState(startId);
  const [, setSaves] = useState(0);
  const [playing, setPlaying] = useState(!!shared) /* her link starts playing on open */, [time, setTime] = useState(0), [length, setLength] = useState(0);
  const [dragging, setDragging] = useState("");
  const own = useChoices(!shared), list = choices ?? own;
  const { shuffle, repeat } = list;
  const setShuffle = (shuffle: boolean) => list.update({ shuffle }), setRepeat = (repeat: (typeof REPEAT)[number]) => list.update({ repeat });
  const [noGl, setNoGl] = useState(false), [muted, setMuted] = useState(!!given || list.muted) /* with a song, videos start muted */;
  useEffect(() => { if (list.muted) setMuted(true); }, [list.muted]); // the saved mute arrives after loading
  const image = useRef<HTMLImageElement>(null);
  const stage = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);

  const [sheet, setSheet] = useState<"list" | "settings" | "tune" | "fx" | null>(null), [ratio, setRatio] = useState(16 / 9), [big, setBig] = useState(false);
  const settingsBox = useRef<HTMLDetailsElement>(null), listBox = useRef<HTMLDetailsElement>(null);
  // Panels start closed on phones and open on wider screens.
  useEffect(() => {
    if (!loading && matchMedia("(min-width: 768px)").matches) for (const r of [settingsBox, listBox]) if (r.current) r.current.open = true;
  }, [loading]);

  const order = useMemo(() => {
    const ids = items.map(x => x.id);
    if (shuffle) for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; }
    return ids;
  }, [items, shuffle]);
  const allIds = items.map(x => x.id), sorted = list.sort(allIds);
  // "order" is the shuffled or plain order; a plain one follows the arrangement, and unticked items are skipped.
  const queue = (shuffle ? order : sorted).filter(k => list.has(k));
  const placing = useRef(list.place);
  const m = items.find(x => x.id === id) ?? items.find(x => x.id === (queue[0] ?? order[0]));
  // Each file keeps its own settings; a file without any starts at the defaults.
  const prefs = (m && readPrefs(m.id)) || START;
  const { mode, all, speed } = prefs;
  const [vols, setVols] = useVolumes(volumes, !shared);
  const own_ = useOwnSongs(!shared, list, vols.music, v => setVols({ music: v }));
  const music = given ?? (shared ? undefined : own_.music);
  const volume = vols.video, musicVolume = music ? music.volume : vols.music;
  const save = (patch: Partial<Prefs>) => { if (m) { const next = { ...prefs, ...patch }; writePrefs(m.id, next); if (!shared) savePrefs(m.id, next); } setSaves(n => n + 1); };
  const setMode = (mode: Mode) => save({ mode }), setSpeed = (speed: number) => save({ speed }), setVolume = (video: number) => setVols({ video });
  const setMusicVolume = (v: number) => music ? music.setVolume(v) : setVols({ music: v });
  const setAll = (all: Prefs["all"]) => save({ all });

  const go = (d: number) => {
    if (!m) return;
    setTime(0); setLength(0);
    const all = shuffle ? order : sorted;
    for (let step = 1; step <= all.length; step++) {
      const next = all[(all.indexOf(m.id) + d * step + all.length * step) % all.length];
      if (list.has(next)) return setId(next);
    }
  };
  const ended = () => {
    if (!m) return;
    if (repeat === "one") { if (video.current) { video.current.currentTime = 0; video.current.play(); } return; }
    const all = shuffle ? order : sorted;
    if (!all.slice(all.indexOf(m.id) + 1).some(k => list.has(k))) {
      if (list.has("letter")) onEnd?.(); // the letter opens at the end of every pass; repeat all keeps playing behind it
      if (repeat === "off") { setPlaying(false); return; }
    }
    if (queue.length === 0 || (queue.length === 1 && queue[0] === m.id)) { video.current?.play(); return; }
    go(1);
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return setPlaying(p => !p);
    if (v.paused) v.play().catch(() => setPlaying(false)); else { v.pause(); setPlaying(false); }
  };
  const seek = (t: number) => { if (video.current) video.current.currentTime = t; };
  // Full screen shows the whole player. Where the browser can't do that (iPhone), it covers the page instead.
  const full = () => {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (!big) stage.current?.requestFullscreen?.().catch(() => {});
    setBig(!big);
    setSheet(null);
  };
  useEffect(() => {
    const sync = () => { if (!document.fullscreenElement) setBig(false); };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  // In your own player, starting a song mutes the video so they don't talk over each other.
  useEffect(() => { if (!shared && music?.on) setMuted(true); }, [shared, music?.on]);
  const endedRef = useRef(ended);
  endedRef.current = ended;
  // Photos advance as a slideshow while playing.
  useEffect(() => {
    if (!playing || m?.type !== "photo") return;
    const t = setTimeout(() => endedRef.current(), 5000 / speed);
    return () => clearTimeout(t);
  }, [playing, m?.id, m?.type, speed]);
  useEffect(() => { if (video.current) { applyVolume(video.current, volume); video.current.playbackRate = speed; if (video.current.readyState) setLength(video.current.duration); } }, [volume, speed, m?.id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input,select,button,a")) return;
      const actions: Record<string, () => void> = {
        " ": toggle, n: () => go(1), p: () => go(-1), f: full,
        ArrowRight: () => seek((video.current?.currentTime ?? 0) + 5), ArrowLeft: () => seek((video.current?.currentTime ?? 0) - 5),
        ArrowUp: () => setVolume(Math.min(1, volume + 0.1)), ArrowDown: () => setVolume(Math.max(0, volume - 0.1)),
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
  const pick = (x: string) => { setTime(0); setLength(0); setId(x); };
  const styles = <div className="grid grid-cols-3 gap-2 p-2">{(Object.keys(MODES) as Mode[]).map(k => <button key={k} className="btn !flex-col !rounded-xl !px-1 !py-1 text-xs" aria-pressed={mode === k} onClick={() => setMode(k)}><Pixel art={k} size={18} />{MODES[k].label}</button>)}</div>;
  const sliders = (
    <div className="space-y-2 p-3">
            {mode === "rpg16" && <label className="block text-sm font-bold">Palette <select className="btn" value={settings.palette} onChange={e => change({ palette: +e.target.value })}>{["Vivid", "Warm", "Cool"].map((n, v) => <option key={n} value={v}>{n}</option>)}</select></label>}
            {SLIDERS.map(([key, label, min, max, step]) => <label key={key} className="block text-sm font-bold"><span className="flex justify-between">{label}<output>{+settings[key].toFixed(2)}</output></span>
              <input type="range" className="h-7 w-full" min={min} max={max} step={step} value={settings[key]} onChange={e => change({ [key]: +e.target.value })} /></label>)}
            <button className="btn w-full" onClick={() => change(DEFAULTS[mode])}>Reset</button>
          </div>
  );
  const songOn = !!music?.on;
  const firstPhoto = items.find(x => x.type === "photo");
  const photoSpeed = !isVideo ? speed : ((firstPhoto && readPrefs(firstPhoto.id)) || START).speed;
  const speedForAll = (speed: number) => {
    for (const x of items) if (x.type === "photo") { const next = { ...(readPrefs(x.id) || START), speed }; writePrefs(x.id, next); savePrefs(x.id, next); }
    setSaves(n => n + 1);
  };
  // Drag by the handle. Pointer events work for both mouse and touch.
  placing.current = list.place;
  const drag = (e: React.PointerEvent, keys: string[], k: string) => {
    e.preventDefault();
    const box = (e.currentTarget as HTMLElement).closest("ul");
    setDragging(k);
    const move = (ev: PointerEvent) => {
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("li[data-key]")?.dataset.key;
      if (over && keys.includes(over)) placing.current(keys, k, over);
      if (box) { const r = box.getBoundingClientRect(); if (ev.clientY < r.top + 32) box.scrollTop -= 10; else if (ev.clientY > r.bottom - 32) box.scrollTop += 10; }
    };
    const end = () => { setDragging(""); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  };
  const row = (keys: string[], k: string, name: string, body: React.ReactNode) => <li key={k} data-key={k} className={`flex items-center gap-1 rounded-xl ${dragging === k ? "bg-cotton shadow-md" : ""}`}>
    <input type="checkbox" className="h-5 w-5 shrink-0" aria-label={`Play ${name}`} checked={list.has(k)} onChange={() => list.toggle(k)} />
    {body}
    {keys.length > 1 && <button className="h-11 w-9 shrink-0 cursor-grab touch-none select-none text-xl text-berry active:cursor-grabbing" aria-label={`Drag ${name} to reorder`} title="Drag to reorder"
      onPointerDown={e => drag(e, keys, k)}
      onKeyDown={e => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); const l = list.sort(keys), to = l[l.indexOf(k) + d]; if (to) list.place(keys, k, to); }}>≡</button>}
  </li>;
  const videoList = <ul className="max-h-72 overflow-y-auto p-2">{sorted.map(k => { const x = items.find(i => i.id === k)!; return row(allIds, k, x.name,
    <button aria-current={x.id === m.id} className={`flex min-w-0 grow items-center gap-2 rounded-xl p-2 text-left hover:bg-blush ${x.id === m.id ? "bg-blush font-extrabold text-berry" : ""}`} onClick={() => pick(x.id)}><Thumb m={x} className="h-10 w-16 shrink-0 rounded-md" /><span className="min-w-0 truncate">{x.name}</span></button>); })}
    {onLetter && row(["letter"], "letter", "the letter", <button className="flex min-w-0 grow items-center gap-2 rounded-xl p-2 text-left hover:bg-blush" onClick={() => { setSheet(null); onLetter(); }}><span aria-hidden className="grid h-10 w-16 shrink-0 place-items-center rounded-md bg-blush text-xl">💌</span><span className="min-w-0 truncate">A letter for you</span></button>)}</ul>;
  const songKeys = music?.names.map((_, i) => `song:${i}`) ?? [];
  const playlist = !music ? videoList : <>
    <div role="tablist" className="grid grid-cols-2 gap-2 p-2 pb-0">{(["video", "music"] as const).map(t => <button key={t} role="tab" className="btn" aria-selected={tab === t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === "video" ? "Video" : "Music"}</button>)}</div>
    {tab === "video" ? videoList : !music.names.length ? <p className="p-3 text-center text-sm font-bold">No songs yet. <a className="underline" href="/gift">Add songs</a></p>
    : <><MusicPanel music={music} list={list} /><ul className="max-h-48 overflow-y-auto p-2">{list.sort(songKeys).map(k => { const i = +k.slice(5), now = songOn && i === music.current; return row(songKeys, k, music.names[i],
      <button className={`flex min-w-0 grow items-center gap-2 rounded-xl p-2 text-left hover:bg-blush ${now ? "bg-blush font-extrabold text-berry" : ""}`} onClick={() => { if (now) return music.set(false); if (!list.has(k)) list.toggle(k); music.set(true, i); }}>
      <span aria-hidden>♫</span><span className="min-w-0 grow truncate">{music.names[i]}</span><span className="text-sm">{now ? "Pause" : "Play"}</span></button>); })}</ul></>}
  </>;
  const controls = <>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn" title="Shuffle" aria-pressed={shuffle} onClick={() => { setId(m.id); setShuffle(!shuffle); }}><Icon name="shuffle" />Shuffle</button>
              <button className="btn" title="Repeat" aria-pressed={repeat !== "off"} onClick={() => setRepeat(REPEAT[(REPEAT.indexOf(repeat) + 1) % 3])}><Icon name="repeat" />Repeat: {repeat}</button>
            </div>
            {!shared && firstPhoto && <>
              <label className="flex items-center justify-between gap-2">Time per photo<select className="btn" value={photoSpeed} onChange={e => isVideo ? speedForAll(+e.target.value) : setSpeed(+e.target.value)}>{[2, 3, 5, 8, 10, 15].map(s => <option key={s} value={5 / s}>{s} seconds</option>)}</select></label>
              {!isVideo && <button className="btn" onClick={() => speedForAll(speed)}>Use this time for all photos</button>}
            </>}
            {(isVideo || !shared) && <>
              <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2 md:min-w-48 md:flex-1">

                <button className="btn !px-0" aria-label={muted ? "Unmute" : "Mute"} title={muted ? "Unmute" : "Mute"} aria-pressed={muted} onClick={() => { setMuted(!muted); list.update({ muted: !muted }); }}><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{muted || volume === 0 ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.500a5 5 0 0 1 0 7M20 6a9 9 0 0 1 0 12" />}</svg></button>
                <input aria-label="Video volume" title="Video volume" type="range" className="h-8 w-full" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={e => { setMuted(false); if (list.muted) list.update({ muted: false }); setVolume(+e.target.value); }} />
              </div>
            </>}
            {(music || !shared) && <label className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2 md:min-w-48 md:flex-1" title="Music volume"><span aria-hidden className="justify-self-center text-xl">♫</span>
              <input aria-label="Music volume" type="range" className="h-8 w-full" min={0} max={1} step={0.05} value={musicVolume} onChange={e => setMusicVolume(+e.target.value)} /></label>}
            {isVideo && <>
              <label className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2 md:w-40" title="Speed"><svg aria-hidden className="justify-self-center" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 18a9 9 0 1 1 16 0M12 14l4-5" /></svg><select aria-label="Speed" className="btn w-full" value={speed} onChange={e => setSpeed(+e.target.value)}>{[0.5, 1, 1.25, 1.5, 2].map(x => <option key={x} value={x}>{x}x</option>)}</select></label>
            </>}
  </>;
  return (
    <div className="gb-grid grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_18rem]">
      <div ref={stage} className={`gb-stage ${big ? "gb-full fixed inset-0 z-50" : "min-w-0"}`} style={{ "--gb-off": shared || big ? "1.5rem" : "5.4rem" } as React.CSSProperties}>
      <section className={`gb-shell ${sheet === "tune" ? "gb-tune" : ""} window relative flex min-w-0 flex-col ${sheet === "tune" ? "max-md:h-[calc(58dvh-5.4rem)] md:block" : `md:block ${shared ? "max-md:h-[calc(100dvh-1.5rem)]" : "max-md:h-[calc(100dvh-5.4rem)]"}`}`}>
        <Advance />
        <ColorCase />
        <RefCase />
        <div className="gbx gb-brand"><span>POLYPLAYER</span><i /><b aria-hidden className="gb-win" /></div>
        <div className="gb-off titlebar"><h1 className="min-w-0 grow truncate">♡ Now playing: {m.name}</h1><button className={`btn ${big ? "" : "md:hidden"}`} aria-label="Playlist" title="Playlist" onClick={() => setSheet("list")}><svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h13M3 12h8M3 18h8" /><path d="M15 12.5v7l6-3.500z" fill="currentColor" /></svg></button><button className="btn" aria-label={big ? "Exit full screen" : "Fullscreen"} title="Fullscreen (F)" onClick={full}>{big ? "✕" : <Icon name="full" />}</button></div>
        <div className={`gb-bezel flex min-h-0 grow flex-col p-3 ${big ? "pb-10" : "max-md:pb-10 md:block"}`}>
          <div className="gbx gb-hud gb-top"><div><span>{playing ? "▶ PLAY" : "❚❚ PAUSE"}</span><span className="min-w-0 grow truncate">{m.name}</span></div></div>
          <div className={`gb-area flex grow items-center justify-center ${big ? "min-h-[40vh] [container-type:size]" : "min-h-0 max-md:[container-type:size] md:block md:[container-type:inline-size]"}`}>
          <div className={`gb-frame flex flex-col rounded-2xl border-4 border-rose bg-ink p-1 ${big ? "" : "md:mx-auto md:w-fit md:p-2"}`}>
            <div style={{ "--r": ratio } as React.CSSProperties} className={`gb-media relative grid min-h-0 place-items-center overflow-hidden text-white ${big ? "aspect-[var(--r)] w-[min(100cqw_-_16px,(100cqh_-_16px)_*_var(--r))]" : "max-md:aspect-[var(--r)] max-md:w-[min(100cqw_-_16px,(100cqh_-_16px)_*_var(--r))] md:aspect-[var(--r)] md:w-[min(100cqw_-_24px,max(16rem,100dvh_-_26rem)*var(--r))]"}`}>
              {!m.url ? <p className="p-4 text-center">{m.name} could not be opened. Reload the page to try again.</p>
                : isVideo ? <video key={m.id} ref={video} crossOrigin="anonymous" src={m.url} playsInline autoPlay={playing} muted={muted} onClick={toggle} onEnded={ended}
                    onPlay={() => setPlaying(true)} onPause={e => { if (!e.currentTarget.ended) setPlaying(false); }}
                    onTimeUpdate={e => { setTime(e.currentTarget.currentTime); setLength(e.currentTarget.duration || 0); }}
                    onLoadedMetadata={e => { const v = e.currentTarget; setRatio(v.videoWidth / v.videoHeight || 16 / 9); setLength(v.duration); applyVolume(v, volume); v.playbackRate = speed; if (playing) v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => setPlaying(false)); }); /* browsers may refuse autoplay with sound */ }}
                    className={`h-full min-h-0 w-full object-contain ${effect ? "opacity-0" : ""}`} />
                : <img key={m.id} ref={image} crossOrigin="anonymous" src={m.url} alt={m.name} onLoad={e => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 16 / 9)} className={`h-full min-h-0 w-full object-contain ${effect ? "opacity-0" : ""}`} />}
              {effect && <RetroCanvas source={() => video.current ?? image.current} settings={settings} mode={mode} onFail={() => setNoGl(true)} />}
            </div>
          </div>
          </div>
          <div className="gbx gb-hud gb-bot">
            {isVideo && <input style={{ "--p": `${length ? time / length * 100 : 0}%` } as React.CSSProperties} aria-label="Seek" type="range" min={0} max={length || 0} step={0.1} value={time} onChange={e => seek(+e.target.value)} />}
            <div><span className="grow">{isVideo ? `${clock(time).padStart(5, "0")} / ${clock(length || 0).padStart(5, "0")}` : "PHOTO"}</span>
              <button aria-label={`Send hearts. Volume ${muted ? 0 : Math.round(volume * 100)}%`} onClick={burst}><svg aria-hidden width="18" height="18" viewBox="0 0 8 8" fill="currentColor" shapeRendering="crispEdges"><path d="M0 3h2V2h1V1h1v6H3V6H2V5H0zM5 3h1v2H5zM6 2h1v4H6z" /></svg><span aria-hidden className="flex items-end gap-0.5">{[1, 2, 3, 4, 5].map(n => <span key={n} className={`w-1 ${!muted && volume >= n / 5 - 0.01 ? "bg-[#f48fc4]" : "bg-white/25"}`} style={{ height: 3 + n * 2 }} />)}</span></button></div>
            {captions?.[m.id] && <p className="max-h-10 overflow-y-auto text-center">{captions[m.id]}</p>}
          </div>
          <div aria-hidden className="gbx gb-label"><span>GAME BOY</span><em>ADVANCE</em><span className="gb-color">{Array.from("COLOR", (c, i) => <b key={i}>{c}</b>)}</span></div>
          <div className={`gb-off ${sheet === "tune" ? (big ? "hidden" : "max-md:hidden") : "contents"}`}>
          {captions?.[m.id] && <p className="mt-2 max-h-20 shrink-0 overflow-y-auto text-center font-bold">{captions[m.id]}</p>}
          {isVideo && <div className="mt-2 flex items-center gap-2 text-sm font-bold">
            <span>{clock(time)}</span>
            <input aria-label="Seek" type="range" className="h-8 min-w-0 grow" min={0} max={length || 0} step={0.1} value={time} onChange={e => seek(+e.target.value)} />
            <span>{clock(length || 0)}</span>
          </div>}
          <div className="relative mt-2 flex items-center justify-center gap-2">
            {extras}
            <button className="btn" aria-label="Previous" title="Previous (P)" onClick={() => go(-1)}><Icon name="prev" /></button>
            <button className="btn btn-main !min-h-14 !min-w-14" aria-label={playing ? "Pause" : "Play"} title="Play or pause (Space)" onClick={toggle}><Icon name={playing ? "pause" : "play"} /></button>
            <button className="btn" aria-label="Next" title="Next (N)" onClick={() => go(1)}><Icon name="next" /></button>
            <button className={`absolute right-0 grid h-11 w-11 place-items-center text-berry ${big ? "" : "md:hidden"}`} aria-label="Settings" title="Settings" onClick={() => setSheet("settings")}><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.5" /><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="19" r="2.5" /></svg></button>
          </div>
          </div>
          {!big && <div className="gb-off mx-auto mt-2 hidden w-full max-w-3xl items-center justify-center gap-3 text-sm font-bold md:flex md:flex-wrap">{controls}</div>}
        </div>
        <Pad playing={playing} prev={() => go(-1)} next={() => go(1)} toggle={toggle}
          louder={() => { setMuted(false); setVolume(Math.min(1, volume + 0.1)); }} softer={() => setVolume(Math.max(0, volume - 0.1))}
          stop={() => { video.current?.pause(); seek(0); setPlaying(false); }}>{extras}</Pad>
        <nav className="gbx gb-nav">{([["list", "Playlist", "list"], ["fx", "Effects", "fx"], ["settings", "Settings", "gear"]] as const).map(([k, label, art]) => {
          const target = k === "fx" && !shared ? "tune" : k;
          return <button key={k} aria-pressed={sheet === target} onClick={() => { setSheet(sheet === target ? null : target); if (target === "tune") window.scrollTo(0, 0); }}><Bits art={art} />{label}</button>;
        })}<button aria-pressed={big} onClick={full}><Bits art="full" />{big ? "Exit" : "Fullscreen"}</button></nav>
      </section>
      {overlay}
      {!given && own_.element}
      {sheet === "tune" && <div role="dialog" aria-label="Player Settings" className={`gb-sheet ${big ? "gb-big" : ""} window fixed inset-x-1 bottom-1 z-[60] flex h-[41dvh] flex-col`}>
        <h2 className="titlebar !py-1 text-sm">Player Settings<span className="flex gap-2"><button className="btn !min-h-9 text-xs" onClick={() => change(DEFAULTS[mode])}>Reset</button><button className="btn !min-h-9 !min-w-9" aria-label="Close" onClick={() => setSheet(null)}>✕</button></span></h2>
        <div className="min-h-0 overflow-y-auto p-2 text-xs font-bold">
          <div className="grid grid-cols-3 gap-1">{(Object.keys(MODES) as Mode[]).map(k => <button key={k} className="btn !min-h-9 !px-1 text-xs" aria-pressed={mode === k} onClick={() => setMode(k)}>{MODES[k].label}</button>)}</div>
          {mode === "rpg16" && <label className="mt-2 flex items-center justify-between">Palette <select className="btn !min-h-9" value={settings.palette} onChange={e => change({ palette: +e.target.value })}>{["Vivid", "Warm", "Cool"].map((n, v) => <option key={n} value={v}>{n}</option>)}</select></label>}
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">{SLIDERS.map(([key, label, min, max, step]) => <label key={key} className="block"><span className="flex justify-between gap-1">{label}<output>{+settings[key].toFixed(2)}</output></span>
            <input type="range" className="h-8 w-full" min={min} max={max} step={step} value={settings[key]} onChange={e => change({ [key]: +e.target.value })} /></label>)}</div>
        </div>
      </div>}
      {sheet && sheet !== "tune" && <div className={`gb-sheet ${big ? "gb-big" : ""} fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-2`} onClick={() => setSheet(null)}>
        <div role="dialog" aria-label={sheet === "list" ? "Playlist" : sheet === "fx" ? "Effects" : "Settings"} className="window flex max-h-[70dvh] w-full max-w-md flex-col" onClick={e => e.stopPropagation()}>
          <h2 className="titlebar">{sheet === "list" ? `Playlist ${sorted.indexOf(m.id) + 1} / ${items.length}` : sheet === "fx" ? "Effects" : "Settings"}<button className="btn" aria-label="Close" onClick={() => setSheet(null)}>✕</button></h2>
          <div className="min-h-0 overflow-y-auto">
            {sheet === "list" ? playlist : sheet === "fx" ? styles : <div className="grid gap-2 p-3 text-sm font-bold">
              {controls}
              <div className="-mx-2">{styles}</div>
              {extras && <div className="relative h-11">{extras}</div>}
              {!shared && <button className="btn w-full" onClick={() => { setSheet("tune"); window.scrollTo(0, 0); }}>Player Settings</button>}
            </div>}
          </div>
        </div>
      </div>}
      </div>
      <aside className="gb-off space-y-4 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto">
        <div className="window max-md:hidden"><h2 className="titlebar">Choose your style</h2>
          {styles}
          <p className="px-3 pb-3 text-sm">{noGl ? "Effects are unavailable in this browser, so the original is shown. Reload to retry." : "Your original file is not changed."}</p>
        </div>
        <details ref={listBox} className="window min-w-0 max-md:hidden"><summary className="titlebar cursor-pointer">Playlist <span>{sorted.indexOf(m.id) + 1} / {items.length}</span></summary>
          {playlist}
        </details>
        {!shared && <details ref={settingsBox} className="window max-md:hidden"><summary className="titlebar cursor-pointer">Player Settings</summary>
          {sliders}
        </details>}
      </aside>
    </div>
  );
}
