import { burst } from "@/lib/hearts";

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
export function Pad(p: { playing: boolean; prev: Act; next: Act; louder: Act; softer: Act; toggle: Act; stop: Act; children?: React.ReactNode }) {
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
        <button onClick={burst}><i />Select</button>
        <button onClick={burst}><i />Start</button>
      </div>
      <div aria-hidden className="gb-speaker" />
    </div>
  );
}

// The translucent Advance casing (desktop only), drawn in the reference picture's coordinates.
const BODY = "M330 100H520V90H640V80H1150V90H1290V100H1390V112H1450V128H1500V150H1540V180H1565V220H1580V290H1592V380H1604V470H1615V660H1600V720H1580V770H1550V800H1500V818H1420V830H1340V845H1230V860H1090V872H900V882H720V872H560V860H440V845H330V830H240V815H170V795H125V765H95V725H72V650H60V520H68V420H80V320H95V240H110V195H135V165H170V140H230V120H330Z";
export const Advance = () => (
  <svg aria-hidden className="gba-shell" viewBox="50 60 1580 830" shapeRendering="crispEdges">
    <path d={BODY} fill="#5d2f66" opacity=".25" transform="translate(0 18)" />
    <path d="M120 180v-30h55v-25h150v-18h90v50H200v40h-80ZM1545 175v-30h-55v-25h-150v-18h-90v50h210v40h85Z" fill="#e9e5f0" stroke="#72517f" strokeWidth="8" />
    <path d={BODY} fill="#e77aae" fillOpacity=".9" stroke="#7d3a72" strokeWidth="11" />
    <g fill="#a94f83" opacity=".4">
      <path d="M160 195h95v55h-95zM190 560h170v14H190zM210 590h14v150h-14zM1350 300h150v12h-150zM1420 312h12v90h-12zM330 790h210v30H330zM690 100h260v22H690zM1180 800h150v16h-150z" />
      {[[410, 130], [1255, 130], [135, 710], [1545, 710], [140, 560], [345, 550], [1525, 505], [1360, 255], [325, 265]].map(([x, y]) => <g key={`${x}.${y}`}><circle cx={x} cy={y} r="22" /><circle cx={x} cy={y} r="9" fill="#f7c4dd" /></g>)}
    </g>
    <path d={BODY} fill="none" stroke="#ffd3e8" strokeOpacity=".65" strokeWidth="14" transform="translate(32 20) scale(.962 .958)" />
    <path d="M150 260h60v-70h130v-35h120v30H360v40h-90v60h-60v120h-60ZM1540 560h35v110h-20v60h-35Z" fill="#fff1f8" opacity=".28" />
    <circle cx="245" cy="420" r="128" fill="#a94f83" opacity=".35" />
    <path d="M470 135H1205V150H1250V175H1275V230H1290V690H1275V740H1240V780H1150V797H1030V805H640V797H525V780H440V745H405V690H390V230H405V180H430V150H470Z" fill="#211d2c" stroke="#171522" strokeWidth="8" />
    <circle cx="1358" cy="216" r="24" fill="#a9d957" opacity=".35" />
    <rect x="1345" y="203" width="26" height="26" fill="#a9d957" stroke="#4f6b2c" strokeWidth="5" />
    <text x="1393" y="230" fill="#5d2f66" fontSize="34" style={{ fontFamily: "var(--font-pixel)" }}>POWER</text>
  </svg>
);

// The translucent Color casing for upright phones. It stretches with the console.
const CASE = "M60 30H140V18H260V10H740V18H860V30H920V48H950V80H965V520H975V900H965V1300H950V1390H920V1425H860V1445H700V1455H300V1445H140V1425H80V1390H50V1300H35V900H25V520H35V80H50V48H60Z";
export const ColorCase = () => (
  <svg aria-hidden className="gbc-shell" viewBox="0 0 1000 1470" preserveAspectRatio="none" shapeRendering="crispEdges">
    <path d={CASE} fill="#ec72bc" stroke="#8a3a7e" strokeWidth="12" />
    <path d={CASE} fill="none" stroke="#ffb8e0" strokeWidth="16" transform="translate(30 30) scale(.94 .958)" />
    <g fill="#b9438f" opacity=".3">
      <path d="M400 800h330v22H400zM90 560h20v230H90zM890 620h20v200h-20zM120 1180h240v18H120zM420 1230h120v26H420zM560 790h90v40h-90zM820 560h60v70h-60z" />
      {[[425, 815], [545, 935], [160, 1130], [150, 1235], [480, 1005], [860, 1070], [100, 500], [900, 500]].map(([x, y]) => <circle key={`${x}.${y}`} cx={x} cy={y} r="17" fill="none" stroke="#b9438f" strokeWidth="11" />)}
    </g>
    <path d="M70 120h40v330H70zM890 900h35v260h-35z" fill="#fff" opacity=".18" />
  </svg>
);
