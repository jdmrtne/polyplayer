# POLYPLAYER
Private photo and video player with live Game Boy, 16-bit RPG and N64-style effects.

## Local setup (Node 20+)
1. Supabase: run `supabase/migrations/001_media.sql` once in the SQL Editor.
2. Authentication: enable Email. URL Configuration: Site URL `http://localhost:3000`, redirect URL `http://localhost:3000/auth/callback**`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. `npm install`, then `npm run dev`.

## Sign-up emails
Supabase's built-in email service only sends to members of your Supabase organization and is heavily rate limited.
Test with your team address. For anyone else, set up custom SMTP (Authentication > SMTP Settings).

## Deploy to Vercel
1. Push the folder to a private GitHub repository (`.env.local` is ignored by git).
2. In Vercel, import the repository. It detects Next.js.
3. Before deploying, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key). Never add the secret or service-role key.
4. In Supabase, set the Site URL to your Vercel address and add `https://YOUR-APP.vercel.app/auth/callback**` to redirect URLs. Keep the localhost one.
5. If you change an environment variable, redeploy.

## Checklist after deploying
Register and confirm, log in, reset password, upload a photo and video, play each style, delete, and confirm a second account sees none of it.

## Limits
50 MB per file. Playback links last 6 hours; reload to renew.
