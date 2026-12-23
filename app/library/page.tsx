"use client";
import Link from "next/link";
import { useState } from "react";
import { useMedia } from "@/components/MediaStore";
import { Pixel } from "@/components/Pixel";
import { Thumb } from "@/components/Thumb";
import { ShareLink } from "@/components/ShareLink";
import { mb } from "@/lib/media";

export default function Library() {
  const { items, remove, loading, error } = useMedia();
  const [q, setQ] = useState(""), [type, setType] = useState("all"), [list, setList] = useState(false), [picked, setPicked] = useState<string[]>([]);
  const shown = items.filter(m => (type === "all" || m.type === type) && m.name.toLowerCase().includes(q.toLowerCase()));
  const chosen = shown.filter(m => picked.includes(m.id));
  async function removeChosen() {
    if (!confirm(`Delete ${chosen.length} file(s) permanently?`)) return;
    for (const m of chosen) await remove(m);
    setPicked([]);
  }
  return (
    <section className="window">
      <h1 className="titlebar">Media library <Link href="/upload" className="btn btn-main">Upload</Link></h1>
      <div className="p-3">
        <ShareLink />
        <div className="mb-3 flex flex-wrap gap-2">
          <input aria-label="Search by name" placeholder="Search your media…" value={q} onChange={e => setQ(e.target.value)} className="btn grow !justify-start" />
          {[["all", "All"], ["photo", "Photos"], ["video", "Videos"]].map(([v, l]) => <button key={v} className="btn" aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
          <button className="btn" onClick={() => setList(!list)}>{list ? "Grid view" : "List view"}</button>
          {chosen.length > 0 && <button className="btn btn-main" onClick={removeChosen}>Delete {chosen.length} selected</button>}
        </div>
        <p role="status">{loading ? "Loading your library…" : error}</p>
        {!loading && !shown.length && <div className="py-10 text-center text-berry"><div className="flex justify-center"><Pixel art="cat" size={72} /></div><p className="text-ink">No media here yet. Upload a memory or clear your search.</p></div>}
        <ul className={list ? "space-y-2" : "grid grid-cols-2 gap-3 md:grid-cols-4"}>
          {shown.map(m => (
            <li key={m.id} className={`window relative p-2 transition hover:-translate-y-0.5 ${list ? "flex items-center gap-2" : ""}`}>
              <label className={list ? "p-2" : "absolute left-3 top-3 z-10 rounded-lg bg-white p-1.5 leading-none"}><input type="checkbox" aria-label={`Select ${m.name}`} checked={picked.includes(m.id)} onChange={e => setPicked(p => e.target.checked ? [...p, m.id] : p.filter(i => i !== m.id))} /></label>
              <Link href={`/player?id=${m.id}`} className={list ? "flex min-w-0 grow items-center gap-3" : "block"}>
                <Thumb m={m} className={list ? "h-14 w-20 rounded-lg" : "aspect-video w-full rounded-lg"} />
                <span className="min-w-0"><span className="block truncate font-bold" title={m.name}>{m.name}</span>
                  <span className="block text-sm">{m.type === "video" ? "▶ Video" : "✿ Photo"}, {mb(m.size)}</span></span>
              </Link>
              <button className="p-2 text-sm font-bold text-berry underline" onClick={() => confirm(`Delete ${m.name} permanently?`) && remove(m)}>Delete</button>
            </li>))}
        </ul>
      </div>
    </section>
  );
}
