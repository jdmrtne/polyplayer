import "./globals.css";
import Link from "next/link";
import { Pixel } from "@/components/Pixel";
import { MediaProvider } from "@/components/MediaStore";
import { SignOut } from "@/components/SignOut";

export const metadata = { title: "POLYPLAYER" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&family=Silkscreen&display=swap" /></head>
      <body>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-rose bg-blush px-4 py-2">
          <Link href="/library" className="font-pixel flex items-center gap-2 text-xl text-berry"><Pixel art="heart" />POLYPLAYER</Link>
          <nav className="flex flex-wrap gap-2"><Link className="btn" href="/library">Library</Link><Link className="btn" href="/upload">Upload</Link><Link className="btn" href="/player">Player</Link><SignOut /></nav>
        </header>
        <main className="mx-auto max-w-6xl p-3 md:p-5"><MediaProvider>{children}</MediaProvider></main>
        <footer className="pb-6 text-center font-bold text-berry">♡ made for your memories ♡</footer>
      </body>
    </html>
  );
}
