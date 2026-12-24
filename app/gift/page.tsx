"use client";
import { useEffect, useState } from "react";
import { useMedia } from "@/components/MediaStore";
import { ShareLink } from "@/components/ShareLink";
import { Thumb } from "@/components/Thumb";
import { supabase } from "@/lib/supabase/client";
import { BUCKET, MAX_BYTES } from "@/lib/media";
import { EMPTY, Gift, songsOf, voicesOf } from "@/lib/gift";

const box = "w-full rounded-xl border-2 border-rose bg-white p-2 font-normal";

// A themed button in place of the browser's file field.
function Pick({ label, accept, multiple, onFiles }: { label: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
  return <label className="btn pick w-full cursor-pointer !border-dashed">{label}
    <input type="file" className="sr-only" accept={accept} multiple={multiple} onChange={e => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
  </label>;
}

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
  async function upload(key: "photo", file?: File) {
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
  async function addAudio(key: "songs" | "voices", files: File[]) {
    const db = supabase(), user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Log in again.");
    const list = [...(key === "songs" ? songsOf(g) : voicesOf(g))], skipped: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith("audio/") || file.size > MAX_BYTES) { skipped.push(file.name); continue; }
      setNote(`Uploading ${file.name}…`);
      const path = `${user.id}/${key}-${crypto.randomUUID()}`;
      const { error } = await db.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (error) skipped.push(file.name); else list.push({ path, name: file.name.replace(/\.[^.]+$/, "") });
    }
    const next = { ...g, [key === "songs" ? "song" : "voice"]: "", [key]: list };
    setG(next); await save(next);
    if (skipped.length) setNote(`Not uploaded (audio under 50 MB only): ${skipped.join(", ")}`);
  }
  async function removeAudio(key: "songs" | "voices", path: string) {
    const next = { ...g, [key === "songs" ? "song" : "voice"]: "", [key]: (key === "songs" ? songsOf(g) : voicesOf(g)).filter(s => s.path !== path) };
    setG(next); await save(next);
    await supabase().storage.from(BUCKET).remove([path]);
  }
  const section = (key: keyof Gift["on"], label: string, body: React.ReactNode) => (
    <div className="window">
      <label className="titlebar !justify-start cursor-pointer"><input type="checkbox" className="h-5 w-5" checked={g.on[key]} onChange={e => set({ on: { ...g.on, [key]: e.target.checked } })} />{label}</label>
      {g.on[key] && <div className="space-y-2 p-3 font-bold">{body}</div>}
    </div>);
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
        <p>Start screen photo</p>
        <Pick label={g.photo ? "Replace photo" : "+ Choose photo"} accept="image/jpeg,image/png,image/webp,image/gif" onFiles={f => upload("photo", f[0])} />
        {preview && <img src={preview} alt="Start screen photo" className="aspect-square w-40 rounded-md object-cover" />}
        {g.photo ? <button className="btn text-sm" onClick={removePhoto}>Remove photo</button>
          : <p className="text-sm">No photo chosen, so your first uploaded memory photo is used.</p>}
      </>)}
      {section("welcome", "Welcome message (after Press start)", <textarea aria-label="Welcome message" rows={4} className={box} placeholder="Write what she sees before the player opens" value={g.welcome} onChange={e => set({ welcome: e.target.value })} />)}
      {section("captions", "Captions", items.length ? items.map(m => <label key={m.id} className="flex items-center gap-2">
        <Thumb m={m} className="h-12 w-16 shrink-0 rounded-md" />
        <input className={box} aria-label={`Caption for ${m.name}`} placeholder={m.name} value={g.captions[m.id] ?? ""} onChange={e => set({ captions: { ...g.captions, [m.id]: e.target.value } })} />
      </label>) : <p>Upload memories first.</p>)}
      {section("song", "Our songs", <>
        {songsOf(g).map(s => <div key={s.path} className="flex items-center gap-2 rounded-xl bg-blush p-2">
          <span aria-hidden>♫</span><span className="min-w-0 grow truncate">{s.name}</span>
          <button className="btn text-sm" onClick={() => removeAudio("songs", s.path)}>Remove</button>
        </div>)}
        <Pick label="+ Add songs" accept="audio/*" multiple onFiles={f => addAudio("songs", f)} />
      </>)}
      {section("letter", "Letter after the last memory", <textarea aria-label="Letter" rows={7} className={box} value={g.letter} onChange={e => set({ letter: e.target.value })} />)}
      {section("notes", "“Open when…” notes", <>
        {g.notes.map((n, i) => <div key={i} className="space-y-1">
          <input className={box} aria-label="Note title" placeholder="Open when you miss me" value={n.title} onChange={e => editNote(i, { title: e.target.value })} />
          <textarea className={box} aria-label="Note message" rows={3} value={n.text} onChange={e => editNote(i, { text: e.target.value })} />
          <button className="btn text-sm" onClick={() => set({ notes: g.notes.filter((_, k) => k !== i) })}>Remove note</button>
        </div>)}
        <button className="btn" onClick={() => set({ notes: [...g.notes, { title: "", text: "" }] })}>Add note</button>
      </>)}
      {section("voice", "Voice messages", <>
        {voicesOf(g).map(s => <div key={s.path} className="flex items-center gap-2 rounded-xl bg-blush p-2">
          <span aria-hidden>🎙</span><span className="min-w-0 grow truncate">{s.name}</span>
          <button className="btn text-sm" onClick={() => removeAudio("voices", s.path)}>Remove</button>
        </div>)}
        <Pick label="+ Add voice messages" accept="audio/*" multiple onFiles={f => addAudio("voices", f)} />
      </>)}
      <button className="btn btn-main w-full" onClick={() => save()}>Save</button>
      <p role="status" className="text-center font-bold">{note}</p>
      <ShareLink />
    </div>
  );
}
