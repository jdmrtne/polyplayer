import "./globals.css";
import Link from "next/link";
import { MediaProvider } from "@/components/MediaStore";
import { SignOut } from "@/components/SignOut";

export const metadata = { title: "POLYPLAYER" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Silkscreen&display=swap" /></head>
      <body>
        <header className="flex flex-wrap items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
          <Link href="/library" className="font-pixel text-xl">POLYPLAYER</Link>
          <nav className="flex gap-4"><Link href="/library">Library</Link><Link href="/upload">Upload</Link><Link href="/player">Player</Link><SignOut /></nav>
        </header>
        <main className="mx-auto max-w-5xl p-4"><MediaProvider>{children}</MediaProvider></main>
      </body>
    </html>
  );
}
