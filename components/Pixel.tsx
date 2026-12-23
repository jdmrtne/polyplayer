const ART = {
  heart: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
  cat: ["#.......#", "##.....##", "#########", "#.#####.#", "#########", "###.#.###", ".#######."],
  gameboy: ["#######", "#.....#", "#.....#", "#######", "#.###.#", "#######"],
  rpg16: [".#####.", "##.##.#", "#...#.#", "##.####", "##...##"],
  n64: ["...#...", ".#####.", "#..#..#", "##.#.##", ".#####.", "...#..."],
};
export function Pixel({ art, size = 24 }: { art: keyof typeof ART; size?: number }) {
  const rows = ART[art];
  return <svg aria-hidden width={size} height={(size * rows.length) / rows[0].length} viewBox={`0 0 ${rows[0].length} ${rows.length}`} fill="currentColor" shapeRendering="crispEdges">
    {rows.flatMap((r, y) => [...r].map((c, x) => c === "#" && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />))}
  </svg>;
}
const PATHS = {
  play: "M7 4l13 8-13 8z", pause: "M6 4h4v16H6zM14 4h4v16h-4z", prev: "M5 5h3v14H5zM19 5v14L9 12z", next: "M16 5h3v14h-3zM5 5l10 7-10 7z",
  shuffle: "M3 6h4l8 10h2v-3l5 4-5 4v-3h-3L6 8H3zm0 10h3l2-2 2 2-3 3H3zm11-11h3V2l5 4-5 4V7h-2l-2 2-2-2z",
  repeat: "M5 6h11V3l5 4-5 4V8H7v4H5zm14 6v6H8v3l-5-4 5-4v3h9v-4z", full: "M3 3h7v3H6v4H3zm11 0h7v7h-3V6h-4zM3 14h3v4h4v3H3zm15 0h3v7h-7v-3h4z",
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d={PATHS[name]} /></svg>;
