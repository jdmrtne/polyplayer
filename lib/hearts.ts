// Pixel hearts that fly out of a tapped button. Plain DOM nodes, so they never re-render the player.
const COLORS = ["#ff8cc6", "#ff2e93", "#e5334f", "#ffffff"];
const HEART = "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z";
const MAX = 80;
let alive = 0;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function burst(e: { currentTarget: Element }) {
  const box = e.currentTarget.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  const host = document.fullscreenElement ?? document.body; // only the fullscreen element is drawn in fullscreen
  for (let n = Math.round(rand(8, 12)); n > 0 && alive < MAX; n--) {
    const size = rand(12, 34), heart = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    heart.setAttribute("viewBox", "0 0 7 6");
    heart.setAttribute("shape-rendering", "crispEdges");
    heart.setAttribute("aria-hidden", "true");
    heart.innerHTML = `<path d="${HEART}" fill="${COLORS[Math.floor(Math.random() * COLORS.length)]}"/>`;
    heart.style.cssText = `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;pointer-events:none;z-index:2147483647;filter:drop-shadow(0 0 1px #7d2a62)`;
    host.appendChild(heart);
    alive++;
    const dx = rand(-0.4, 0.4) * innerWidth, up = rand(0.3, 0.8) * innerHeight, sway = rand(-40, 40);
    heart.animate([
      { transform: "translate(0,0) scale(.4)", opacity: 1 },
      { transform: `translate(${dx * 0.4 + sway}px,${-up * 0.45}px) scale(1)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${dx * 0.7 - sway}px,${-up * 0.75}px) scale(1)`, opacity: 0.8, offset: 0.7 },
      { transform: `translate(${dx}px,${-up}px) scale(.9)`, opacity: 0 },
    ], { duration: rand(2000, 3000), easing: "ease-out", fill: "forwards" }).onfinish = () => { heart.remove(); alive--; };
  }
}
