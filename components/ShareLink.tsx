"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { readPrefs } from "@/lib/prefs";
import { useMedia } from "./MediaStore";

export function ShareLink() {
  const { items } = useMedia();
  const [link, setLink] = useState(""), [note, setNote] = useState("");
  async function create() {
    const prefs = Object.fromEntries(items.map(m => [m.id, readPrefs(m.id)]).filter(([, p]) => p));
    const db = supabase();
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Log in again.");
    const { data, error } = await db.from("shares").upsert({ user_id: user.id, prefs }).select("token").single();
    if (error) return setNote(`Could not create the link: ${error.message}`);
    const url = `${location.origin}/share/${data.token}`;
    setLink(url);
    try { await navigator.clipboard.writeText(url); setNote("Link copied."); } catch { setNote("Copy the link below."); }
  }
  async function stop() {
    const { error } = await supabase().from("shares").delete().not("user_id", "is", null);
    if (error) return setNote(`Could not stop sharing: ${error.message}`);
    setLink(""); setNote("Sharing stopped. The old link no longer works.");
  }
  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-main" onClick={create}>Get player link</button>
        <button className="btn" onClick={stop}>Stop sharing</button>
      </div>
      {link && <input readOnly aria-label="Player link" value={link} onFocus={e => e.target.select()} className="btn w-full !justify-start" />}
      <p role="status">{note}</p>
    </div>
  );
}
