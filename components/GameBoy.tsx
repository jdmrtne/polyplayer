// Presentational Game Boy parts for phones. Every button calls a handler the player already has.
const ICONS = {
  list: ["##.#####", "........", "##.#####", "........", "##.#####"],
  fx: ["..#....", ".###...", "..#..##", "....##.", "...##..", "..##...", ".##...."],
  gear: ["..#.#..", ".#####.", "##...##", ".#...#.", "##...##", ".#####.", "..#.#.."],
  full: ["###..###", "#......#", "#......#", "........", "#......#", "#......#", "###..###"],
};
export const Bits = ({ art, size = 20 }: { art: keyof typeof ICONS; size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox={`0 0 ${ICONS[art][0].length} ${ICONS[art].length}`} fill="currentColor" shapeRendering="crispEdges">
    {ICONS[art].flatMap((r, y) => Array.from(r, (c, x) => c === "#" ? <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" /> : null))}
  </svg>
);

type Act = () => void;
export function Pad(p: { playing: boolean; prev: Act; next: Act; louder: Act; softer: Act; toggle: Act; stop: Act; select: Act; children?: React.ReactNode }) {
  const arrows = [["up", "▲", "Volume up", p.louder], ["left", "◀", "Previous", p.prev], ["right", "▶", "Next", p.next], ["down", "▼", "Volume down", p.softer]] as const;
  return (
    <div className="gbx gb-pad">
      <div className="gb-dpad">{arrows.map(([d, c, label, act]) => <button key={d} className={`gb-${d}`} aria-label={label} onClick={act}>{c}</button>)}</div>
      <div className="gb-ab">
        <button className="gb-round gb-b" aria-label="Stop and rewind" onClick={p.stop}>B</button>
        <button className="gb-round" aria-label={p.playing ? "Pause" : "Play"} onClick={p.toggle}>A</button>
      </div>
      <div className="gb-extra">{p.children}</div>
      <div className="gb-pills">
        <button onClick={p.select}><i />Select</button>
        <button onClick={p.toggle}><i />Start</button>
      </div>
      <div aria-hidden className="gb-speaker" />
    </div>
  );
}
