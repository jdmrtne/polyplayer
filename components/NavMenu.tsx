"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SignOut } from "./SignOut";

export function NavMenu() {
  const [open, setOpen] = useState(false), path = usePathname();
  useEffect(() => setOpen(false), [path]);
  if (path.startsWith("/share/")) return null;
  return (<>
    <button className="btn md:hidden" aria-label="Menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</button>
    <nav id="nav" className={`${open ? "flex" : "hidden"} w-full flex-col gap-2 md:flex md:w-auto md:flex-row`}>
      {["Library", "Upload", "Player", "Gift"].map(n => <Link key={n} className={`btn ${path === `/${n.toLowerCase()}` ? "btn-main" : ""}`} href={`/${n.toLowerCase()}`} onClick={() => setOpen(false)}>{n}</Link>)}
      <SignOut />
    </nav>
  </>);
}
