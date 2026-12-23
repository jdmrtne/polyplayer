import { RetroPlayer } from "@/components/RetroPlayer";
export default async function Player({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return <RetroPlayer startId={(await searchParams).id} />;
}
