// Artwork with live text and a real button laid over it. Positions are percentages of each image.
const ART = [
  { src: "/theme/start-tall.webp", show: "portrait:block", ratio: 1024 / 1536, days: [16.1, 56, 67.9, 9.5], start: [20, 68.7, 60, 9.1] },
  { src: "/theme/start-wide.webp", show: "landscape:block", ratio: 1678 / 937, days: [26.2, 62.4, 48.5, 9.8], start: [29.8, 74.3, 41.7, 13.3] },
];
const at = ([left, top, width, height]: number[]) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });

export function StartScreen({ name, days, onStart }: { name: string; days: number | null; onStart: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[#fbc4df]">
      {ART.map(a => <div key={a.src} className={`relative hidden [container-type:inline-size] ${a.show}`} style={{ width: `min(100vw, ${100 * a.ratio}dvh)`, aspectRatio: a.ratio }}>
        <img src={a.src} alt={`Happy monthsary${name && `, ${name}`}`} className="h-full w-full" />
        <div style={at(a.days)} className="absolute grid place-items-center rounded-full border-2 border-rose bg-blush font-bold text-[3.4cqw] landscape:text-[2.2cqw]">
          <span>Player 1 + Player 2{days !== null && <>: <b className="text-[1.7em] text-berry">{days}</b> days</>}</span>
        </div>
        <button style={at(a.start)} onClick={onStart} className="btn btn-main absolute !min-h-0 !border-4 font-bold text-[6cqw] landscape:text-[3.6cqw]">▶ PRESS START</button>
      </div>)}
    </div>
  );
}
