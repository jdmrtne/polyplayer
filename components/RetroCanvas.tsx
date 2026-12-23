"use client";
import { useEffect, useRef } from "react";
import { createRenderer, Settings, Source } from "@/lib/gl/engine";

type Props = { source: () => Source | null; settings: Settings; onFail: () => void };

export function RetroCanvas(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    const el = canvas.current!;
    const renderer = createRenderer(el);
    if (!renderer) return latest.current.onFail();
    let raf = 0, last = "";
    const lost = () => latest.current.onFail();
    el.addEventListener("webglcontextlost", lost);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { source, settings, onFail } = latest.current, s = source();
      if (!s) return;
      const video = s instanceof HTMLVideoElement;
      if (video ? s.readyState < 2 : !s.complete || !s.naturalWidth) return;
      // Redraw only when the frame, file or settings change.
      const stamp = [s.src, video ? s.currentTime : 0, ...Object.values(settings)].join();
      if (stamp === last) return;
      last = stamp;
      try { renderer.draw(s, video ? s.videoWidth : s.naturalWidth, video ? s.videoHeight : s.naturalHeight, settings); }
      catch { cancelAnimationFrame(raf); onFail(); }
    };
    tick();
    return () => { cancelAnimationFrame(raf); el.removeEventListener("webglcontextlost", lost); renderer.dispose(); };
  }, []);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-contain [image-rendering:pixelated]" />;
}
