"use client";
import Link from "next/link";
import { useMedia } from "@/components/MediaStore";
import { Pixel } from "@/components/Pixel";

export default function Upload() {
  const { add, uploads } = useMedia();
  const take = (list: FileList | null) => add(Array.from(list ?? []));
  return (
    <section className="window mx-auto max-w-2xl">
      <h1 className="titlebar">Upload files</h1>
      <div className="p-4 text-center">
        <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files); }} className="rounded-2xl border-4 border-dashed border-rose bg-shell px-4 py-10">
          <div className="flex justify-center text-berry"><Pixel art="cat" size={88} /></div>
          <p className="my-3 text-lg font-bold">Drag and drop your photos or videos here</p>
          <label className="pick btn btn-main">Browse files<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" className="sr-only" onChange={e => { take(e.target.files); e.target.value = ""; }} /></label>
          <p className="mt-3 text-sm">JPEG, PNG, WebP, GIF, MP4 or WebM, up to 50 MB each</p>
        </div>
        <ul role="status" className="my-3 space-y-2 text-left">{uploads.map(u => <li key={u.key} className="rounded-xl bg-blush p-2 break-all"><b>{u.name}</b>: {u.error ? `✕ ${u.error}` : u.percent === 100 ? "♡ Uploaded" : <progress className="w-full accent-berry" max={100} value={u.percent} />}</li>)}</ul>
        <Link href="/library" className="btn">Go to library</Link>
      </div>
    </section>
  );
}
