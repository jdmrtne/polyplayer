"use client";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
export function SignOut() {
  if (["/login", "/register", "/forgot-password"].includes(usePathname())) return null;
  // Full page load clears the in-memory media list.
  return <button className="btn" onClick={async () => { await supabase().auth.signOut(); location.assign("/login"); }}>Log out</button>;
}
