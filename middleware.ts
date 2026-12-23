import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Fails closed: with no config or no valid user, private routes redirect to /login.
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req }), user = null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const db = createServerClient(url, key, { cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: list => {
        list.forEach(c => req.cookies.set(c.name, c.value));
        res = NextResponse.next({ request: req });
        list.forEach(c => res.cookies.set(c.name, c.value, c.options));
      },
    } });
    user = (await db.auth.getUser()).data.user;
  }
  const path = req.nextUrl.pathname;
  const guest = ["/login", "/register", "/forgot-password"].includes(path);
  const to = !user && !guest ? "/login" : user && guest ? "/library" : null;
  if (!to) return res;
  const redirect = NextResponse.redirect(new URL(to, req.url));
  res.cookies.getAll().forEach(c => redirect.cookies.set(c));
  return redirect;
}
export const config = { matcher: ["/", "/gift", "/library/:path*", "/upload/:path*", "/player/:path*", "/reset-password", "/login", "/register", "/forgot-password"] };
