# Handoff
- Run: npm install, then npm run dev
- State: components/MediaStore.tsx (in-memory; replace with Supabase)
- Types, style modes, samples: lib/media.ts
- Player: components/RetroPlayer.tsx (WebGL canvas goes inside the frame div)
- Env vars (.env.example, unused so far): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
- Supabase setup, SQL migrations and Vercel docs: still to write
- See PROJECT_STATUS.md for what is done

## Supabase auth setup
1. Create a project; copy its URL and anon key into .env.local (see .env.example). Never use the service-role key.
2. Authentication > Providers: enable Email.
3. Authentication > URL Configuration: set the Site URL and add <site>/auth/callback** to Redirect URLs (localhost and Vercel).
4. Open email links in the same browser that requested them.

## Database setup
Run supabase/migrations/001_media.sql once in the Supabase SQL Editor. Limit is 50 MB per file.
Test isolation with two accounts: the second must not see, open or delete the first's files.
