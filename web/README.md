# NIBIRU Crews

Fans who would otherwise go alone get matched into small, safe crews (3–5 people) for a set,
with a public meet point and a group chat.

Stack: Next.js 16 (App Router) + Tailwind 4, Supabase (Postgres, anonymous auth, row-level security,
Realtime chat), Recharts for the organizer stats, optional Spotify import.

## Run it locally

Needs Node 22.18+ (or 23.6+; tests and the seed builder run `.ts` files directly) and Docker running.

```bash
cd web
npm run setup   # npm install + local Supabase (migrations + seed) + .env.local from .env.example
npm run dev     # http://127.0.0.1:3000 — admin password: demo
```

The first `npm run setup` downloads the Supabase Docker images (a few minutes). `.env.example` already holds the
Supabase CLI's fixed local keys, so nothing needs filling in; an existing `.env.local` is left untouched.

Use `127.0.0.1`, not `localhost`: Spotify only accepts loopback redirect URIs, and the session cookie
belongs to the host name you open.

| URL | What |
| --- | --- |
| `/` | The NIBIRU app mock (static, `public/app/`). The "Vii singur? Găsește-ți crew-ul" card opens Crews as a fan already signed in to the NIBIRU account (`/api/nibiru/login`): it takes the next free `NIB-10xx` ticket, skips to "Despre tine" (with the rules) and pre-selects the artists the account has tickets for. |
| `/crews` | Fan journey without an account: how it works + rules → ticket login → about you → artists → lineup → crew → chat |
| `/admin/security`, `/admin/stats` | Organizer screens, HTTP basic auth with `ADMIN_PASSWORD` (any user name) |

**Two phones on the same Wi‑Fi** (tested): set `NEXT_PUBLIC_SUPABASE_URL=http://<your LAN IP>:54321` in `.env.local`,
then `npm run build && npm start -- -H 0.0.0.0` and open `http://<your LAN IP>:3000` on both phones.
The URL is baked in at build time, so rebuild after changing it. Over plain `http` on a LAN IP the browser
disables service workers, so the airplane-mode feature and Spotify (https/loopback only) need HTTPS:
use the cloud setup below for the real phone demo.

## Demo script

Ticket codes (in `seed/tickets.csv`): `NIB-RAP` and `NIB-TRAP` (adults), `NIB-1001`…`NIB-1010` (free adult codes),
`NIB-17` (17-year-old).

Pick the situation in the app mock under **Profil > Demo prezentare** (switching signs the phone out of Crews and
removes its live fan, so each preset starts fresh): NIBIRU account with a ticket (Andrei, or Maria for the women-only
option, or Ioana at 17), account without a ticket, no account with a ticket code, no account and no ticket. Account
presets skip rules and login, take gender from the account and pre-select the artists the account has tickets for;
the others go through how it works + rules → ticket code → about you. Two phones on the same account preset both show
up with that name, so for the pitch use different presets.

Both phones give the same answers so they land in the same crew: party style **Activ**, fan level **4**,
artists **RO Rap A, B, C and F**, then **Vreau crew** on **RO Rap F**. Gender is free on both phones: the seed crews
for RO Rap F already have 2+ women and two free seats. (If you regenerate the seed, check this again.)

1. Phone A: `NIB-RAP` → crew with meet point.
Each phone shows "Te căutăm un crew…" for a few seconds, then "Ți-am găsit crew-ul!".

2. Phone B: `NIB-1001` → same crew. Send a message; it shows on phone A (~0.2–0.5 s in tests).
3. Phone A: flag the message → "Trimis echipei de securitate". Open `/admin/security`: it's there.
4. `/admin/stats`: anonymous counts and charts.
5. `NIB-17`: sees the lineup, every crew button says 18+.
6. Organizers' **Resetează demo** removes everyone who signed up live and frees their tickets (seed stays).

## Matching (`src/lib/matching.ts`, tested in `tests/`)

- Crews are per set. Fans choose which artists they want a crew for, then wait to be assigned.
  Assignment runs in rounds every 4 s while someone waits (`assignmentRound` in `src/lib/crews.ts`).
- The set itself counts as shared taste: everyone asking is going to the same concert.
- Score = shared artists (Jaccard) × vibe, where vibe (0.5–1) is how close age, party style
  (chill/activ) and self-rated fan level (1–5) are. No shared artist, no match.
- Hard rules: verified ticket, 18+, code of conduct, profile done. Women-only fans are only placed with women.
  A mixed crew never has exactly one woman. **Location is never used, not even a home city.**
- New requests fill the best crew with room first (nobody is reshuffled), then form new crews.
  Fans with no fit keep waiting and see their closest matches.
- A fan who left a crew and asks again at that set goes back to it last: only if no other crew (existing or new)
  takes them after `LEFT_CREW_WAIT_MS` (12 s) of waiting. Leaving is stored in `crew_leaves`.
- **Demo arrivals** (`DEMO_ARRIVALS=1`): a festival has thousands of fans, the seed has 80. While someone waits,
  each round the two most compatible seed fans also ask for a crew at that set (women first for a woman), so a
  crew forms within seconds even for unusual tastes (99% of random tastes within 4 rounds in a simulation).
  "Resetează demo" removes them again. Leave it empty in production.

`npm test` runs the matching tests.

## Data

- Schema, RLS and realtime: `supabase/migrations/`. Browsers can only read their own rows and post in
  their own crews; everything that decides trust runs on the server with the secret key.
- Seed: edit `seed/*.csv` (swap the placeholder artists for the real lineup), then
  `npm run seed:build && npm run db:reset`. Seed crews keep one seat free for live demo users.
- `seed/artists.csv` also holds past Beach, Please! (2022–2026) and NIBIRU 2026 artists; `event` is the festival
  (this year's, or the most recent past one) and groups the artist picker. An artist without a row in
  `sets.csv` does not play this year: pickable and matched from Spotify as wider taste, but not one of the 3 required picks.
- Artist photos and Spotify IDs: `node --env-file=.env.local scripts/fetch-artist-images.ts` fills rows without a photo
  (exact name match, saved to `public/artists/`), then `npm run seed:build`. Check the photos: a same-name artist can slip in.
- Spotify artists outside the catalog go to `user_spotify_artists` and count, at lower weight, in matching
  (`TASTE_WEIGHT` in `src/lib/matching.ts`). Development Mode apps get no genres from Spotify, so genres come from the catalog.
- After a schema change: `npm run db:types` regenerates `src/lib/supabase/types.ts`.

## Cloud / Vercel

1. Create a Supabase project, enable **Anonymous sign-ins** (Authentication → Sign In / Providers).
2. `npx supabase link --project-ref <ref>` then `npx supabase db push --remote --include-seed`
   (without `--remote` it pushes to the local stack; add `--yes` when run from an agent session).
3. On Vercel, set the variables from `.env.example`. For Spotify, add the deployed
   `https://<domain>/api/spotify/callback` as redirect URI in the Spotify app and in `SPOTIFY_REDIRECT_URI`.

## Known limits

- Two fans asking for the same set at the same instant can, rarely, leave a crew below 3 or with one woman;
  the fix is moving `runAssignment` into one locked Postgres function.
- The admin screens use one shared password.
- Spotify import is built but untested without app keys.

## What is faked (say it in the pitch)

- Tickets are a table of demo codes; in production this connects to the ticketing system.
- The 2027 lineup, set times and stages are demo data (real artists, not an announced lineup).
- Spotify apps in Development Mode allow 5 test users.
- The service worker (production builds only) keeps the last crew page and meet point available offline.
