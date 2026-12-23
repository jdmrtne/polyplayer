"use client";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "@/components/MediaStore";
import { GIFT } from "@/lib/gift";

export default function Gift() {
  const { items, loading, error } = useMedia();
  const memories = [...items].reverse(); // oldest upload first
  const [step, setStep] = useState(-1); // -1 is the start screen
  const [typed, setTyped] = useState(0), [yes, setYes] = useState(false);
  const song = useRef<HTMLAudioElement>(null);
  const m = step >= 0 ? memories[step] : undefined;
  const atLetter = step >= 0 && step >= memories.length;
  const days = Math.max(0, Math.floor((Date.now() - new Date(`${GIFT.since}T00:00:00`).getTime()) / 86400000));

  useEffect(() => {
    if (!atLetter || typed >= GIFT.letter.length) return;
    const t = setTimeout(() => setTyped(typed + 1), 40);
    return () => clearTimeout(t);
  }, [atLetter, typed]);

  const start = () => { song.current?.play().catch(() => {}); setStep(0); };
  const again = () => { setStep(-1); setTyped(0); setYes(false); };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blush p-4">
      {GIFT.song && <audio ref={song} src={GIFT.song} loop />}
      <div className="window mx-auto my-4 max-w-lg text-center">
        <h1 className="titlebar font-pixel justify-center">♡ For {GIFT.name} ♡</h1>
        <div className="space-y-4 p-5">
          {step < 0 ? <>
            <p className="font-pixel text-2xl text-berry">Happy monthsary</p>
            <p className="font-bold">Player 1 + Player 2: {days} days</p>
            {error && <p>{error}</p>}
            <button className="btn btn-main font-pixel" disabled={loading} onClick={start}>{loading ? "Loading…" : "Press start"}</button>
          </> : m ? <>
            {m.type === "video"
              ? <video key={m.id} src={m.url} controls playsInline onPlay={() => song.current?.pause()} onEnded={() => song.current?.play()} onPause={() => song.current?.play()} className="mx-auto max-h-[55vh] rounded-xl" />
              : <img key={m.id} src={m.url} alt={GIFT.captions[m.name] ?? "A memory of us"} className="mx-auto max-h-[55vh] rounded-xl" />}
            {GIFT.captions[m.name] && <p className="font-bold">{GIFT.captions[m.name]}</p>}
            <div className="flex justify-center gap-2">
              <button className="btn" onClick={() => { song.current?.play().catch(() => {}); setStep(step - 1); }}>Back</button>
              <button className="btn btn-main" onClick={() => { song.current?.play().catch(() => {}); setStep(step + 1); }}>Next</button>
            </div>
            <p className="text-sm">{step + 1} / {memories.length}</p>
          </> : <>
            <p className="min-h-40 whitespace-pre-line text-left font-bold" onClick={() => setTyped(GIFT.letter.length)}>{GIFT.letter.slice(0, typed)}</p>
            {typed >= GIFT.letter.length && (yes
              ? <p className="font-pixel text-berry">Saved. See you next month ♡</p>
              : <><p className="font-pixel">Continue to next month?</p>
                  <div className="flex justify-center gap-2">
                    <button className="btn btn-main" onClick={() => setYes(true)}>Yes</button>
                    <button className="btn btn-main" onClick={() => setYes(true)}>Yes!</button>
                  </div></>)}
            <button className="btn" onClick={again}>Play again</button>
          </>}
        </div>
      </div>
    </div>
  );
}
