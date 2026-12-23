"use client";
import Link from "next/link";
import { useState } from "react";
import { useMedia } from "@/components/MediaStore";
import { mb } from "@/lib/media";

export default function Library() {
  const { items, remove, loading, error } = useMedia();
  const [q, setQ] = useState(""), [type, setType] = useState("all"), [list, setList] = useState(false);
  const shown = items.filter(m => (type === "all" || m.type === type) && m.name.toLowerCase().includes(q.toLowerCase()));
  return (<>
    <h1 className="font-pixel mb-1 text-2xl">Your library</h1>
    <p className="mb-4">Private to your account.</p>
    <div className="mb-4 flex flex-wrap gap-2">
      <input aria-label="Search by name" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} className="btn grow" />
      {[["all", "All"], ["photo", "Photos"], ["video", "Videos"]].map(([v, l]) => <button key={v} className="btn" aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
      <button className="btn" onClick={() => setList(!list)}>{list ? "Grid view" : "List view"}</button>
    </div>
    <p role="status">{loading ? "Loading your library…" : error}</p>
    {!loading && !shown.length && <p>Nothing to show. Clear the search or <Link className="underline" href="/upload">add files</Link>.</p>}
    <ul className={list ? "space-y-2" : "grid grid-cols-2 gap-3 md:grid-cols-4"}>
      {shown.map(m => (
        <li key={m.id} className={`rounded-lg border-2 border-ink bg-white p-2 ${list ? "flex items-center gap-3" : ""}`}>
          <Link href={`/player?id=${m.id}`} className={list ? "grow" : "block"}>
            {!list && (m.url && m.type === "photo"
              ? <img src={m.url} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              : <span className="grid aspect-video place-items-center bg-grape font-pixel text-white">{m.type}</span>)}
            <span className="block break-all font-bold">{m.name}</span>
            <span className="block text-sm">{m.type}, {mb(m.size)}, added {m.added}</span>
          </Link>
          <button className="text-sm text-berry underline" onClick={() => confirm(`Remove ${m.name}?`) && remove(m)}>Remove</button>
        </li>))}
    </ul>
  </>);
}
