import type { Media } from "@/lib/media";
export function Thumb({ m, className }: { m: Media; className: string }) {
  if (!m.url) return <span className={`${className} grid place-items-center bg-blush text-xs`}>{m.type}</span>;
  return m.type === "photo" ? <img src={m.url} alt="" loading="lazy" className={`${className} bg-blush object-contain`} />
    : <video src={`${m.url}#t=0.5`} muted playsInline preload="metadata" aria-hidden className={`${className} bg-ink object-contain`} />;
}
