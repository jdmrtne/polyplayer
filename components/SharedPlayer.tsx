"use client";
import { useEffect, useRef, useState } from "react";
import { Ctx } from "./MediaStore";
import { RetroPlayer } from "./RetroPlayer";
import { StartScreen } from "./StartScreen";
import { Media } from "@/lib/media";
import { Prefs, START, writePrefs } from "@/lib/prefs";
import { ListState, useChoices } from "@/lib/playlist";
import { applyVolume, useVolumes, Volumes } from "@/lib/volume";
import { Gift } from "@/lib/gift";

type Open = "letter" | "more" | "notes" | "voice" | null;

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { if (n < text.length) { const t = setTimeout(() => setN(n + 1), 40); return () => clearTimeout(t); } }, [n, text]);
  return <p className="whitespace-pre-line" onClick={() => setN(text.length)}>{text.slice(0, n)}</p>;
}

export function SharedPlayer({ items, prefs, gift, volumes, saved }: { saved?: Partial<ListState>; volumes?: Partial<Volumes>; items: Media[]; prefs: Record<string, Prefs>; gift: Gift }) {
  // Every visit starts with the owner's settings. A viewer's changes last only for that visit.
  useState(() => {
    for (const { id } of items) {
      const theirs = prefs[id] ?? START;
      writePrefs(id, { ...START, ...theirs, all: { ...START.all, ...theirs.all } });
    }
  });
  const [started, setStarted] = useState(!gift.on.start), [open, setOpen] = useState<Open>(null);
  const [picked, setPicked] = useState<number | null>(null), [quiet, setQuiet] = useState(false), [touched, setTouched] = useState(false);
  const root = useRef<HTMLDivElement>(null), song = useRef<HTMLAudioElement>(null);
  const hasSong = gift.songs.length > 0, hasLetter = gift.on.letter && !!gift.letter;
  const days = gift.since ? Math.max(0, Math.floor((Date.now() - new Date(`${gift.since}T00:00:00`).getTime()) / 86400000)) : null;

  const [track, setTrack] = useState(0);
  const choices = useChoices(false, saved);
  const songKeys = gift.songs.map((_, i) => `song:${i}`);
  const songQueue = choices.sort(songKeys).filter(choices.has).map(k => +k.slice(5));
  // If the current song gets unticked, move to the first ticked one.
  useEffect(() => { if (songQueue.length && !songQueue.includes(track)) setTrack(songQueue[0]); });
  const [vols, setVols] = useVolumes(volumes, false);
  useEffect(() => { if (song.current) applyVolume(song.current, vols.music); }, [vols.music]);
  const [greeted, setGreeted] = useState(!(gift.on.welcome && gift.welcome.trim()));
  const [unsealed, setUnsealed] = useState(false);
  const openNow = useRef(open);
  openNow.current = open;
  const none = songQueue.length === 0;
  // The song gives way to a voice message.
  useEffect(() => {
    const t = setInterval(() => {
      const s = song.current;
      if (!s || !touched) return;
      const busy = Array.from(root.current?.querySelectorAll<HTMLMediaElement>("audio[data-voice]") ?? [] as HTMLMediaElement[]).some(x => !x.paused && !x.muted && !x.ended);
      if (busy || quiet || none) s.pause(); else if (s.paused) s.play().catch(() => {});
    }, 400);
    return () => clearInterval(t);
  }, [touched, quiet, none]);
  // Try to start the song right away. If the browser blocks it, the first tap starts it.
  useEffect(() => { song.current?.play().then(() => setTouched(true)).catch(() => {}); }, []);
  const begin = () => { setTouched(true); song.current?.play().catch(() => {}); };
  const show = (o: Open) => { setUnsealed(false); setPicked(null); setOpen(o); };

  const hasNotes = gift.on.notes && gift.notes.length > 0, hasVoice = gift.voices.length > 0;
  const extras = (hasNotes || hasVoice) && <button className="absolute left-0 grid h-11 w-11 place-items-center text-berry" aria-label="More for you" title="More for you" onClick={() => show("more")}>
    <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><rect x="8" y="3" width="13" height="13" rx="2" /><path d="M16 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h3" /></svg>
  </button>;
  const note = picked === null ? null : gift.notes[picked];
  const overlay = open && <div className={`fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4`}>
    <div role="dialog" className={`window flex w-full flex-col ${open === "letter" || open === "more" ? "h-[min(36rem,86dvh)] max-w-md" : "max-h-[80dvh] max-w-md"}`}>
      <h2 className="titlebar">{open === "letter" ? "For you" : open === "more" ? "More for you" : open === "voice" ? "Listen" : note?.title || "Open when…"}<button className="btn" aria-label="Close" onClick={() => setOpen(null)}>✕</button></h2>
      <div className="min-h-0 grow overflow-y-auto overflow-x-hidden p-4 font-bold [overflow-wrap:anywhere]">
        {open === "letter" ? unsealed ? <Typed text={gift.letter} />
          : <div className="grid min-h-full place-content-center justify-items-center gap-3 text-center">
            <p className="text-xl font-extrabold text-berry">You got a new message</p>
            <button aria-label="Open the envelope" className="cursor-pointer transition-transform hover:scale-105 active:scale-95" onClick={() => setUnsealed(true)}>
              <svg aria-hidden width="170" height="120" viewBox="0 0 170 120" stroke="var(--color-berry)" strokeWidth="4" strokeLinejoin="round"><rect x="4" y="4" width="162" height="112" rx="8" fill="var(--color-blush)" /><path d="M6 112 66 62M164 112 104 62" fill="none" /><path d="M6 8 85 74 164 8" fill="var(--color-cotton)" /><path d="M85 88c-22-13-19-34-7-34 4 0 7 3 7 7 0-4 3-7 7-7 12 0 15 21-7 34z" fill="var(--color-berry)" /></svg>
            </button>
            <p className="text-sm">Click the envelope to open</p>
          </div>
          : open === "more" ? <div className="grid gap-2">
            {hasNotes && <button className="btn" onClick={() => show("notes")}>✉ Open when…</button>}
            {hasVoice && <button className="btn" onClick={() => show("voice")}>🎙 Voice messages</button>}
          </div>
          : open === "voice" ? <div className="grid gap-3">{gift.voices.map((v, i) => <div key={i}><p>{v.name}</p><audio data-voice controls src={v.path} className="w-full" onPlay={e => e.currentTarget.closest("[role=dialog]")?.querySelectorAll("audio").forEach(a => { if (a !== e.currentTarget) a.pause(); })} /></div>)}</div>
          : note ? <p className="whitespace-pre-line">{note.text}</p>
          : <div className="grid gap-2">{gift.notes.map((n, i) => <button key={i} className="btn" onClick={() => setPicked(i)}>✉ {n.title || `Note ${i + 1}`}</button>)}</div>}
      </div>
    </div>
  </div>;

  return (
    <Ctx.Provider value={{ items, uploads: [], loading: false, error: "", add: async () => {}, remove: async () => {} }}>
      <div ref={root} className="shared-view" onClickCapture={() => { if (!touched) begin(); }}>
        {hasSong && <audio ref={song} crossOrigin="anonymous" src={gift.songs[track].path} loop={songQueue.length === 1} onEnded={() => setTrack(songQueue[(songQueue.indexOf(track) + 1) % songQueue.length] ?? track)} />}
        {started && !greeted ? <div className="fixed inset-0 z-[60] flex items-center justify-center bg-blush p-4">
            <div role="dialog" aria-label="Message" className="window flex min-h-[min(20rem,70dvh)] max-h-[85dvh] w-full max-w-md flex-col">
              <p className="min-h-0 grow content-center overflow-y-auto whitespace-pre-line p-6 text-center text-xl font-bold [overflow-wrap:anywhere]">{gift.welcome}</p>
              <button className="btn btn-main mx-6 mb-5 shrink-0" onClick={() => { begin(); setGreeted(true); }}>OK</button>
            </div>
          </div>
          : started
          ? <RetroPlayer shared choices={choices} volumes={vols} music={hasSong ? { names: gift.songs.map(s => s.name), current: track, on: !quiet, volume: vols.music, setVolume: music => setVols({ music }), audio: song, set: (on, i) => { if (i !== undefined) setTrack(i); setQuiet(!on); } } : undefined} captions={gift.on.captions ? gift.captions : undefined} extras={extras} overlay={overlay} onEnd={() => { if (hasLetter && openNow.current !== "letter") show("letter"); }} onLetter={hasLetter ? () => show("letter") : undefined} />
          : <StartScreen name={gift.name} days={days} photo={gift.photo || items.find(i => i.type === "photo" && i.url)?.url} onStart={() => { begin(); setStarted(true); }} />}
      </div>
    </Ctx.Provider>
  );
}
