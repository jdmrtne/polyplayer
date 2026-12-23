"use client";
import { useEffect, useState } from "react";
import { useMedia } from "@/components/MediaStore";
import { ShareLink } from "@/components/ShareLink";
import { Thumb } from "@/components/Thumb";
import { supabase } from "@/lib/supabase/client";
import { BUCKET, MAX_BYTES } from "@/lib/media";
import { EMPTY, Gift } from "@/lib/gift";

const box = "w-full rounded-xl border-2 border-rose bg-white p-2 font-normal";

export default function GiftEditor() {
  const { items } = useMedia();
  const [g, setG] = useState<Gift>(EMPTY), [ready, setReady] = useState(false), [note, setNote] = useState("");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    setPreview("");
    if (g.photo) supabase().storage.from(BUCKET).createSignedUrl(g.photo, 21600).then(r => setPreview(r.data?.signedUrl ?? ""));
  }, [g.photo]);
  const set = (p: Partial<Gift>) => { setG(x => ({ ...x, ...p })); setNote("Not saved yet."); };

  useEffect(() => { (async () => {
    const { data, error } = await supabase().from("gifts").select("data").maybeSingle();
    if (error) return setNote(`Could not load: ${error.message}`); // never save over what didn't load
    setG({ ...EMPTY, ...data?.data, on: { ...EMPTY.on, ...data?.data?.on } }); setReady(true);
  })(); }, []);

  async function save(next = g) {
    const db = supabase(), user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Log in again.");
    const { error } = await db.from("gifts").upsert({ user_id: user.id, data: next });
    setNote(error ? `Could not save: ${error.message}` : "Saved.");
  }
  async function upload(key: "song" | "voice" | "photo", file?: File) {
    if (!file) return;
    const ok = key === "photo" ? ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) : file.type.startsWith("audio/");
    if (!ok || file.size > MAX_BYTES) return setNote(key === "photo" ? "Choose a JPG, PNG, WebP or GIF under 50 MB." : "Choose an audio file under 50 MB.");
    const db = supabase(), user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Log in again.");
    setNote("Uploading…");
    const path = `${user.id}/${key}-${crypto.randomUUID()}`;
    const { error } = await db.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (error) return setNote(`Upload failed: ${error.message}`);
    if (g[key]) await db.storage.from(BUCKET).remove([g[key]]);
    const next = { ...g, [key]: path };
    setG(next); await save(next);
  }
  const section = (key: keyof Gift["on"], label: string, body: React.ReactNode) => (
    <div className="window">
      <label className="titlebar !justify-start cursor-pointer"><input type="checkbox" className="h-5 w-5" checked={g.on[key]} onChange={e => set({ on: { ...g.on, [key]: e.target.checked } })} />{label}</label>
      {g.on[key] && <div className="space-y-2 p-3 font-bold">{body}</div>}
    </div>);
  const audio = (key: "song" | "voice") => <>
    <input type="file" accept="audio/*" onChange={e => upload(key, e.target.files?.[0])} />
    <p className="text-sm">{g[key] ? "Uploaded. Choose another file to replace it." : "No file yet."}</p>
  </>;
  async function removePhoto() {
    const old = g.photo, next = { ...g, photo: "" };
    setG(next); await save(next);
    await supabase().storage.from(BUCKET).remove([old]);
  }
  const editNote = (i: number, p: Partial<Gift["notes"][number]>) => set({ notes: g.notes.map((n, k) => k === i ? { ...n, ...p } : n) });

  if (!ready) return <p role="status">{note || "Loading…"}</p>;
  return (
    <div className="mx-auto max-w-xl space-y-3">
      <p className="font-bold">Checked items appear on her link. Press Save after changes.</p>
      {section("start", "Opening screen", <>
        <label className="block">Her name<input className={box} value={g.name} onChange={e => set({ name: e.target.value })} /></label>
        <label className="block">Together since<input type="date" className={box} value={g.since} onChange={e => set({ since: e.target.value })} /></label>
        <label className="block">Start screen photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="block w-full" onChange={e => { upload("photo", e.target.files?.[0]); e.target.value = ""; }} /></label>
        {preview && <img src={preview} alt="Start screen photo" className="aspect-square w-40 rounded-md object-cover" />}
        {g.photo ? <button className="text-sm underline" onClick={removePhoto}>Remove photo</button>
          : <p className="text-sm">No photo chosen, so your first uploaded memory photo is used.</p>}
      </>)}
      {section("captions", "Captions", items.length ? items.map(m => <label key={m.id} className="flex items-center gap-2">
        <Thumb m={m} className="h-12 w-16 shrink-0 rounded-md" />
        <input className={box} aria-label={`Caption for ${m.name}`} placeholder={m.name} value={g.captions[m.id] ?? ""} onChange={e => set({ captions: { ...g.captions, [m.id]: e.target.value } })} />
      </label>) : <p>Upload memories first.</p>)}
      {section("song", "Our song", audio("song"))}
      {section("letter", "Letter after the last memory", <textarea aria-label="Letter" rows={7} className={box} value={g.letter} onChange={e => set({ letter: e.target.value })} />)}
      {section("notes", "“Open when…” notes", <>
        {g.notes.map((n, i) => <div key={i} className="space-y-1">
          <input className={box} aria-label="Note title" placeholder="Open when you miss me" value={n.title} onChange={e => editNote(i, { title: e.target.value })} />
          <textarea className={box} aria-label="Note message" rows={3} value={n.text} onChange={e => editNote(i, { text: e.target.value })} />
          <button className="text-sm underline" onClick={() => set({ notes: g.notes.filter((_, k) => k !== i) })}>Remove note</button>
        </div>)}
        <button className="btn" onClick={() => set({ notes: [...g.notes, { title: "", text: "" }] })}>Add note</button>
      </>)}
      {section("voice", "Voice message", audio("voice"))}
      <button className="btn btn-main w-full" onClick={() => save()}>Save</button>
      <p role="status" className="text-center font-bold">{note}</p>
      <ShareLink />
    </div>
  );
}
