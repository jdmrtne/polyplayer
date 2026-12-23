"use client";
import { useEffect, useRef, useState } from "react";
import { Ctx } from "./MediaStore";
import { RetroPlayer } from "./RetroPlayer";
import { StartScreen } from "./StartScreen";
import { Media } from "@/lib/media";
import { Prefs, START, readPrefs, writePrefs } from "@/lib/prefs";
import { Gift } from "@/lib/gift";

type Open = "letter" | "notes" | "voice" | null;

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { if (n < text.length) { const t = setTimeout(() => setN(n + 1), 40); return () => clearTimeout(t); } }, [n, text]);
  return <p className="whitespace-pre-line" onClick={() => setN(text.length)}>{text.slice(0, n)}</p>;
}

export function SharedPlayer({ items, prefs, gift }: { items: Media[]; prefs: Record<string, Prefs>; gift: Gift }) {
  // Player settings are always the owner's. The viewer only keeps their own style choice.
  useState(() => {
    for (const { id } of items) {
      const theirs = prefs[id] ?? START;
      writePrefs(id, { ...(readPrefs(id) ?? theirs), all: { ...START.all, ...theirs.all } });
    }
  });
  const [started, setStarted] = useState(!gift.on.start), [open, setOpen] = useState<Open>(null);
  const [picked, setPicked] = useState<number | null>(null), [quiet, setQuiet] = useState(false), [touched, setTouched] = useState(false);
  const root = useRef<HTMLDivElement>(null), song = useRef<HTMLAudioElement>(null);
  const hasSong = gift.on.song && !!gift.song, hasLetter = gift.on.letter && !!gift.letter;
  const days = gift.since ? Math.max(0, Math.floor((Date.now() - new Date(`${gift.since}T00:00:00`).getTime()) / 86400000)) : null;

  // The song gives way to any video or voice message that is playing with sound.
  useEffect(() => {
    const t = setInterval(() => {
      const s = song.current;
      if (!s || !touched) return;
      const busy = Array.from(root.current?.querySelectorAll<HTMLMediaElement>("video, audio[data-voice]") ?? [] as HTMLMediaElement[]).some(x => !x.paused && !x.muted && !x.ended);
      s.volume = 0.35;
      if (busy || quiet) s.pause(); else if (s.paused) s.play().catch(() => {});
    }, 400);
    return () => clearInterval(t);
  }, [touched, quiet]);
  const begin = () => { setTouched(true); song.current?.play().catch(() => {}); };
  const show = (o: Open) => { setPicked(null); setOpen(o); };

  const extras = <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
    {gift.on.notes && gift.notes.length > 0 && <button className="btn" onClick={() => show("notes")}>Open when…</button>}
    {gift.on.voice && gift.voice && <button className="btn" onClick={() => show("voice")}>🎙 Voice</button>}
    {hasSong && <button className="btn" aria-label="Song" aria-pressed={!quiet} onClick={() => setQuiet(!quiet)}>♫</button>}
  </div>;
  const note = picked === null ? null : gift.notes[picked];
  const overlay = open && <div className={`fixed inset-0 z-[70] flex justify-center bg-ink/40 p-4 ${open === "letter" ? "items-center" : "items-end"}`}>
    <div role="dialog" className={`window flex w-full flex-col ${open === "letter" ? "h-[min(30rem,80dvh)] max-w-sm" : "max-h-[80dvh] max-w-md"}`}>
      <h2 className="titlebar">{open === "letter" ? "For you" : open === "voice" ? "Listen" : note?.title || "Open when…"}<button className="btn" aria-label="Close" onClick={() => setOpen(null)}>✕</button></h2>
      <div className="min-h-0 grow overflow-y-auto overflow-x-hidden p-4 font-bold [overflow-wrap:anywhere]">
        {open === "letter" ? <Typed text={gift.letter} />
          : open === "voice" ? <audio data-voice controls src={gift.voice} className="w-full" />
          : note ? <p className="whitespace-pre-line">{note.text}</p>
          : <div className="grid gap-2">{gift.notes.map((n, i) => <button key={i} className="btn" onClick={() => setPicked(i)}>✉ {n.title || `Note ${i + 1}`}</button>)}</div>}
      </div>
    </div>
  </div>;

  return (
    <Ctx.Provider value={{ items, uploads: [], loading: false, error: "", add: async () => {}, remove: async () => {} }}>
      <div ref={root} className="shared-view" onClickCapture={() => { if (!touched) begin(); }}>
        {hasSong && <audio ref={song} src={gift.song} loop />}
        {started
          ? <RetroPlayer shared captions={gift.on.captions ? gift.captions : undefined} extras={extras} overlay={overlay} onEnd={() => hasLetter && show("letter")} onLetter={hasLetter ? () => show("letter") : undefined} />
          : <StartScreen name={gift.name} days={days} photo={gift.photo || items.find(i => i.type === "photo" && i.url)?.url} onStart={() => { begin(); setStarted(true); }} />}
      </div>
    </Ctx.Provider>
  );
}
