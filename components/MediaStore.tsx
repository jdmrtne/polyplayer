"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { BUCKET, EXT, MAX_BYTES, Media } from "@/lib/media";
import { loadPrefs } from "@/lib/prefs-sync";

export type Upload = { key: string; name: string; percent: number; error?: string };

function put(path: string, file: File, token: string, onProgress: (p: number) => void) {
  return new Promise<void>((done, fail) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`);
    x.setRequestHeader("authorization", `Bearer ${token}`);
    x.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    x.setRequestHeader("content-type", file.type);
    x.upload.onprogress = e => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 95));
    x.onload = () => (x.status < 300 ? done() : fail(new Error(`Upload rejected (${x.status})`)));
    x.onerror = () => fail(new Error("Network error"));
    x.send(file);
  });
}

function useStore() {
  const [items, setItems] = useState<Media[]>([]), [uploads, setUploads] = useState<Upload[]>([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return setLoading(false);
    const db = supabase();
    if (!(await db.auth.getSession()).data.session) return setLoading(false);
    const { data, error } = await db.from("media_files").select().order("created_at", { ascending: false });
    if (error) { setError(`Could not load your library: ${error.message}`); return setLoading(false); }
    const signed = data.length ? (await db.storage.from(BUCKET).createSignedUrls(data.map(r => r.storage_path), 21600)).data : [];
    const problem = await loadPrefs(data.map(r => r.id));
    if (problem) setError(`Could not load your player settings: ${problem}`);
    setItems(data.map((r, i): Media => ({ id: r.id, name: r.file_name, type: r.media_type, mime: r.mime_type, size: r.file_size,
      added: r.created_at.slice(0, 10), path: r.storage_path, url: signed?.[i]?.signedUrl || undefined })));
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function add(files: File[]) {
    const db = supabase();
    for (const file of files) {
      const key = crypto.randomUUID();
      const set = (patch: Partial<Upload>) => setUploads(u => u.map(x => (x.key === key ? { ...x, ...patch } : x)));
      setUploads(u => [...u, { key, name: file.name, percent: 0 }]);
      try {
        if (!EXT[file.type]) throw new Error("Use JPEG, PNG, WebP, GIF, MP4 or WebM");
        if (!file.size || file.size > MAX_BYTES) throw new Error("File must be under 50 MB and not empty");
        const session = (await db.auth.getSession()).data.session;
        if (!session) throw new Error("Log in again");
        const path = `${session.user.id}/${key}.${EXT[file.type]}`;
        await put(path, file, session.access_token, percent => set({ percent }));
        const { error } = await db.from("media_files").insert({ file_name: file.name.slice(-255), storage_path: path,
          media_type: file.type.startsWith("video/") ? "video" : "photo", mime_type: file.type, file_size: file.size });
        if (error) { await db.storage.from(BUCKET).remove([path]); throw error; }
        set({ percent: 100 });
      } catch (e) { set({ error: (e as Error).message }); }
    }
    await load();
  }

  async function remove(m: Media) {
    setError("");
    const db = supabase();
    const file = await db.storage.from(BUCKET).remove([m.path]);
    const failed = file.error ?? (await db.from("media_files").delete().eq("id", m.id)).error;
    if (failed) return setError(`Could not remove ${m.name}: ${failed.message}`);
    setItems(p => p.filter(i => i.id !== m.id));
  }
  return { items, uploads, loading, error, add, remove };
}
export const Ctx = createContext<ReturnType<typeof useStore> | null>(null);
export const useMedia = () => useContext(Ctx)!;
export function MediaProvider({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useStore()}>{children}</Ctx.Provider>;
}
