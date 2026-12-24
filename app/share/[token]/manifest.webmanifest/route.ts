import { manifest } from "@/lib/manifest";
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  return manifest(`/share/${encodeURIComponent((await params).token)}`);
}
