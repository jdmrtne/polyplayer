import { createClient } from "@supabase/supabase-js";
import { SharedPlayer } from "@/components/SharedPlayer";
import { BUCKET, Media } from "@/lib/media";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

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
  return <SharedPlayer items={items} prefs={share.prefs} />;
}
