import { createClient } from "@supabase/supabase-js";
import { SharedPlayer } from "@/components/SharedPlayer";
import { BUCKET, Media } from "@/lib/media";
import { EMPTY, Gift, songsOf, voicesOf } from "@/lib/gift";

export const dynamic = "force-dynamic";
// Each shared link gets its own manifest, so installing it opens her link and not the login page.
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }) {
  return { robots: { index: false }, manifest: `/share/${(await params).token}/manifest.webmanifest` };
}

export default async function Share({ params }: { params: Promise<{ token: string }> }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return <p>Sharing is not set up yet.</p>;
  // The service key stays on the server. Every query below is limited to the link's owner.
  const db = createClient(url, key, { auth: { persistSession: false } });
  const share = (await db.from("shares").select("user_id, prefs").eq("token", (await params).token).maybeSingle()).data;
  if (!share) return <p>This link is not available.</p>;
  const rows = (await db.from("media_files").select().eq("user_id", share.user_id).order("created_at")).data ?? [];
  const signed = rows.length ? (await db.storage.from(BUCKET).createSignedUrls(rows.map(r => r.storage_path), 21600)).data : [];
  const items: Media[] = rows.map((r, i) => ({ id: r.id, name: r.file_name, type: r.media_type, mime: r.mime_type, size: r.file_size,
    added: r.created_at.slice(0, 10), path: r.storage_path, url: signed?.[i]?.signedUrl || undefined }));
  const saved = (await db.from("gifts").select("data").eq("user_id", share.user_id).maybeSingle()).data?.data;
  const gift: Gift = { ...EMPTY, ...saved, on: { ...EMPTY.on, ...saved?.on } };
  // Unchecked items are never sent to the viewer. Only files in the owner's folder are signed.
  const sign = async (on: boolean, path: string) => on && path.startsWith(`${share.user_id}/`) && !path.includes("..")
    ? (await db.storage.from(BUCKET).createSignedUrl(path, 21600)).data?.signedUrl ?? "" : "";
  const visible: Gift = { on: gift.on, welcome: gift.on.welcome ? gift.welcome : "", name: gift.on.start ? gift.name : "", since: gift.on.start ? gift.since : "",
    captions: gift.on.captions ? gift.captions : {}, letter: gift.on.letter ? gift.letter : "", notes: gift.on.notes ? gift.notes : [],
    song: "", songs: (await Promise.all(songsOf(gift).map(async s => ({ name: s.name, path: await sign(gift.on.song, s.path) })))).filter(s => s.path),
    voice: "", voices: (await Promise.all(voicesOf(gift).map(async s => ({ name: s.name, path: await sign(gift.on.voice, s.path) })))).filter(s => s.path),
    photo: await sign(gift.on.start, gift.photo) };
  // Memories start in the order the owner arranged; newer uploads go last.
  const list = (await db.from("play_orders").select("ids, settings").eq("user_id", share.user_id).maybeSingle()).data;
  const order: string[] = list?.ids ?? [];
  const rank = (id: string) => order.includes(id) ? order.indexOf(id) : order.length;
  items.sort((a, b) => rank(a.id) - rank(b.id));
  // Current account settings win over the copy saved when the link was made.
  const live = (await db.from("player_prefs").select("media_id, prefs").eq("user_id", share.user_id)).data ?? [];
  const prefs = { ...share.prefs, ...Object.fromEntries(live.map(r => [r.media_id, r.prefs])) };
  const volumes = (await db.auth.admin.getUserById(share.user_id)).data.user?.user_metadata?.volumes;
  return <SharedPlayer saved={{ ...list?.settings, order }} volumes={volumes} items={items} prefs={prefs} gift={visible} />;
}
