// Opening screen: one of your real photos as an instant print, with the name and day count written under it.
const ART = [
  [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."], // heart
  ["...#...", "...#...", ".#####.", "#######", ".#####.", "...#...", "...#..."], // sparkle
  [".##.##.", "#######", ".##o##.", "##ooo##", ".##o##.", "#######", ".##.##."], // flower
  ["#########", "##.....##", "#.#...#.#", "#..#o#..#", "#...o...#", "#########"], // love letter
];
const TINTS = ["#b94d78", "#ffffff", "#e0668f", "#fff0f5"];

// Scattered by index math rather than Math.random, so the server and browser draw the same screen.
const BITS = Array.from({ length: 26 }, (_, i) => ({
  art: ART[i % 5 === 0 ? 3 : i % 3], tint: TINTS[(i * 3) % 4], left: (i * 37 + 5) % 97,
  size: 14 + ((i * 11) % 22), time: 9 + ((i * 7) % 10), delay: -((i * 53) % 170) / 10,
}));

export function StartScreen({ name, days, photo, onStart }: { name: string; days: number | null; photo?: string; onStart: () => void }) {
  return (
    <div className="start">
      <div className="start-sky" aria-hidden>
        {BITS.map((b, i) => <svg key={i} viewBox={`0 0 ${b.art[0].length} ${b.art.length}`} width={b.size} shapeRendering="crispEdges"
          style={{ left: `${b.left}%`, animationDuration: `${b.time}s`, animationDelay: `${b.delay}s` }}>
          {b.art.flatMap((row, y) => Array.from(row, (c, x) => c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={c === "o" ? "#ffd36b" : b.tint} />))}
        </svg>)}
      </div>
      <div className="start-wrap">
        <figure className="start-print">
          {photo ? <img src={photo} alt="" /> : <div className="start-blank">♥</div>}
          <figcaption>
            Happy monthsary, {name.trim() || "love"}
            {days !== null && <small>{days} {days === 1 ? "day" : "days"} of us</small>}
          </figcaption>
        </figure>
        <button type="button" className="start-btn" onClick={onStart}>Press start</button>
      </div>
    </div>
  );
}
