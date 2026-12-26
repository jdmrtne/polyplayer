import "./globals.css";
import Link from "next/link";
import { Pixel } from "@/components/Pixel";
import { MediaProvider } from "@/components/MediaStore";
import { NavMenu } from "@/components/NavMenu";
import { Pwa } from "@/components/Pwa";

export const metadata = { title: "POLYPLAYER", manifest: "/manifest.webmanifest", icons: { icon: "/pwa/icon-192.png", apple: "/pwa/apple.png" }, appleWebApp: { capable: true, title: "POLYPLAYER" } };
export const viewport = { themeColor: "#FCE4EC" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&family=Gochi+Hand&family=Silkscreen&family=Pixelify+Sans:wght@400..700&display=swap" /></head>
      <body>
        <Pwa />
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-rose bg-blush px-4 py-2">
          <Link href="/library" className="font-pixel flex items-center gap-2 text-xl text-berry"><Pixel art="heart" />POLYPLAYER</Link>
          <NavMenu />
        </header>
        <main className="mx-auto max-w-6xl p-3 md:p-5"><MediaProvider>{children}</MediaProvider></main>
        <footer className="pb-6 text-center font-bold text-berry">♡ made for your memories ♡</footer>
      </body>
    </html>
  );
}
