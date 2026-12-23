"use client";
import Link from "next/link";
import { useMedia } from "@/components/MediaStore";

export default function Upload() {
  const { add, uploads } = useMedia();
  const take = (list: FileList | null) => add(Array.from(list ?? []));
  return (<>
    <h1 className="font-pixel mb-4 text-2xl">Add media</h1>
    <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files); }}
      className="block cursor-pointer rounded-xl border-4 border-dashed border-grape bg-white p-10 text-center focus-within:border-berry">
      Drop photos or videos here, or choose files
      <input type="file" multiple accept="image/*,video/*" className="mx-auto mt-4 block max-w-full" onChange={e => { take(e.target.files); e.target.value = ""; }} />
    </label>
    <p className="mt-3">JPEG, PNG, WebP, GIF, MP4 or WebM, up to 50 MB each.</p>
    <ul role="status" className="my-2">{uploads.map(u => <li key={u.key} className="break-all">{u.name}: {u.error ?? (u.percent === 100 ? "uploaded" : <progress max={100} value={u.percent} />)}</li>)}</ul>
    <Link href="/library" className="underline">Go to library</Link>
  </>);
}
