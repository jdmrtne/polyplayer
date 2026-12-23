## Mobile pass
Burger menu, collapsible controls, settings and playlist, preview follows media shape, fullscreen fallback, favicon.
Checked at 393px and 1100px in headless Chromium; not on a real iPhone.

## Pink kawaii redesign
Restyled nav, player, library (thumbnails, multi-select delete), upload, sign-in. No Supabase, SQL or shader changes.
Tested with stand-in media: build, 360px and 1100px widths, play, style switch. Live Supabase flows NOT retested.

## Phase 8: documentation
README with setup and Vercel steps. NOT deployed; the live checklist in README.md is still outstanding.

## Phase 7: hardening
Security headers, email-link error message, loading state, pause-state sync, cached shader uniforms.
RLS rules tested on local Postgres with stand-in auth/storage schemas (two users isolated); not on real Supabase.
360px player has no sideways scroll. NOT tested: real phones, long videos, large images, GPU memory. iOS ignores the volume slider.
See npm audit before deploying.

## Phase 6: 16-bit RPG and N64
Two more presets, per-style defaults, pixel and color intensity, RPG palette tint (vivid/warm/cool).
Tested in headless Chromium on a photo test pattern. Look on real footage, playback in these two styles, and phones NOT tested.
Settings reset when leaving the player.

## Phase 5: WebGL engine and Game Boy
Shader for video and photos, resolution, brightness, contrast, dithering, fallback to original.
Tested with stand-in media in headless Chromium: palette output, frames update during playback, photo, style switching.
NOT tested: real Supabase signed URLs (CORS), phones, real GPUs, context loss, large images.

## Phase 4: player controls
Play/pause, seek, volume, speed, previous/next, shuffle, repeat (off/all/one), photo slideshow (5 s), fullscreen, keyboard shortcuts.
Browser-tested with stand-in media (play, pause, speed, seek, next, previous, N key, auto-advance). Shuffle, repeat modes, fullscreen, volume, slideshow and phones NOT tested.
Phases 2 and 3 still need a live Supabase test.

## Phase 3: database and storage
Code written: SQL migration with RLS, private bucket, validated uploads with progress, signed URLs (6 h), delete. Build checked only; NOT tested against Supabase.
Removal of sample data: done. Phase 2 live test still outstanding.

# POLYPLAYER status
## Phase 2: authentication
Code written: register, log in, log out, password recovery, protected routes, cookie sessions.
Tested: build; signed-out redirects without Supabase config. NOT tested against a real Supabase project, so not complete.
Link errors redirect to /login?error=link with no message shown yet.

## Phase 1: frontend foundation
Built (production build and type check pass; basic mobile-width browser smoke test passed):
- Navigation, responsive layout
- Library: sample data, grid/list, search, type filter, file info, remove (this session only), empty state
- Upload screen: picker and drag-and-drop, multi-file, local only
- Player screen: local photo/video via native elements, previous/next, fullscreen, playlist, style selector (frame color only)

Not built: database, storage, upload progress, loading states, shuffle, repeat, custom transport controls, keyboard shortcuts, shaders, settings sliders (disabled)

Known limits: added files vanish on reload. Database changes: none.
