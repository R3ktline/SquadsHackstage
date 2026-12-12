# NIBIRU Crews

Fans who would otherwise go to a festival alone get matched into small, safe crews (3–5 people) for a set,
with a public meet point and a group chat.

The app lives in [`web/`](web/). Full details (matching rules, data, demo script, cloud deploy): [`web/README.md`](web/README.md).

## Run it

You need **Node 22.18+** and **Docker** (running).

```bash
cd web
npm run setup   # installs packages, starts a local Supabase (database + demo data), creates .env.local
npm run dev
```

Open **http://127.0.0.1:3000** (use `127.0.0.1`, not `localhost`).
The first `npm run setup` downloads the Supabase Docker images, which takes a few minutes. Nothing needs filling in.

## Try it

- `/`: the NIBIRU app mock. Tap **"Vii singur? Găsește-ți crew-ul"** to open Crews as a signed-in fan.
  Under **Profil > Demo prezentare** you can switch between demo situations (account with ticket, no account, 17-year-old…).
- `/crews`: the fan journey without an account. Ticket codes: `NIB-RAP`, `NIB-TRAP`, `NIB-1001`…`NIB-1010`, `NIB-17` (under 18).
- `/admin`: organizer screens (security inbox, audience stats). Any user name, password **`demo`**.
  **Resetează demo** there removes everyone who signed up live.

To see two fans match and chat, use one normal and one private browser window (or two browsers):
same answers on both (party style **Activ**, fan level **4**, artists **RO Rap A, B, C, F**), then **Vreau crew** on **RO Rap F**.

## Not available locally

- **Spotify import**: hidden without Spotify app keys.
- **Offline mode**: only in a production build (`npm run build && npm start`).

## Stop

`npx supabase stop` (in `web/`) stops the local database containers.
