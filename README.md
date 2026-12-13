# Squads / NIBIRU SQUADS

Fanii care altfel ar merge singuri la festival sunt potriviți în squad-uri mici și sigure (3–5 oameni) pentru un set,
cu un punct de întâlnire public și un chat de grup.

**Live: [crews-nine.vercel.app](https://crews-nine.vercel.app)**, rulează pe Vercel, cu Supabase în cloud. Nu trebuie instalat nimic.

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="web/docs/screenshots/1-aplicatia-nibiru.png" width="200" alt="Aplicația NIBIRU cu cardul Găsește-ți squad-ul"> | <img src="web/docs/screenshots/2-reguli.png" width="200" alt="Regulile squad-ului"> | <img src="web/docs/screenshots/3-artisti.png" width="200" alt="Alegerea artiștilor"> | <img src="web/docs/screenshots/4-lineup.png" width="200" alt="Lineup cu seturi recomandate"> |
| Intrarea din aplicația NIBIRU | Regulile, înainte de squad | Ce asculți? | Seturi recomandate |
| <img src="web/docs/screenshots/5-cautare-squad.png" width="200" alt="Căutarea unui squad"> | <img src="web/docs/screenshots/6-squad.png" width="200" alt="Squad-ul găsit, cu punctul de întâlnire"> | <img src="web/docs/screenshots/7-chat.png" width="200" alt="Chat-ul squad-ului cu întrebarea de început"> | <img src="web/docs/screenshots/8-organizatori.png" width="200" alt="Statistici pentru organizatori"> |
| Îți căutăm squad-ul | Squad + punct de întâlnire | Chat de grup | Ecranul organizatorilor |

Aplicația e în [`web/`](web/). Detalii (regulile de potrivire, date, deploy în cloud), în engleză: [`web/README.md`](web/README.md).

## Rulare locală

Ai nevoie de **Node 22.18+** și **Docker** (pornit).

```bash
cd web
npm run setup   # instalează pachetele, pornește Supabase local (bază de date + date demo), creează .env.local
npm run dev
```

Deschide **http://127.0.0.1:3000** (folosește `127.0.0.1`, nu `localhost`).
Primul `npm run setup` descarcă imaginile Docker pentru Supabase și durează câteva minute. Nu trebuie completat nimic.

## Ce poți încerca

- `/`: ecranul de start, unde alegi una dintre cele două aplicații construite pe același motor (potrivire, siguranță, chat, organizatori):
  - **NIBIRU Squad**: macheta aplicației NIBIRU. Apasă **„Găsește-ți squad-ul”** ca să intri în Squad ca fan logat.
    Din **Profil > Demo prezentare** poți schimba situația (cont cu bilet, fără cont, 17 ani…).
  - **Squads**: aceeași aplicație, de sine stătătoare, pentru orice petrecere sau eveniment live (concert acustic,
    rooftop party, concert INNA, club night), cu artiști Global Records. Intri cu un cod: `SQD-1001`…`SQD-1010`,
    `SQD-17` (sub 18 ani), sau cumperi un bilet demo din **Calendar** (deschis oricui; biletele sunt pe eveniment).
    Potrivirea (`src/lib/matching.ts`) e neschimbată. Aplicația e aleasă în `src/lib/brand.ts`, rama ei (nume, logo,
    bara de jos) e în `src/app/crews/shell.tsx`, iar datele sunt filtrate după festivalul aplicației (`festivals.brand`).
    Schimbi aplicația de pe `/`: fanul conectat în cealaltă e deconectat, iar biletul lui se eliberează.
- `/crews`: parcursul fără cont. Coduri de bilet: `NIB-RAP`, `NIB-TRAP`, `NIB-1001`…`NIB-1010`, `NIB-17` (sub 18 ani).
- `/admin`: ecranele organizatorilor (rapoarte de securitate, statistici). Orice nume de utilizator, parola **`demo`** local.
  Statisticile sunt ale aplicației deschise ultima dată în acel browser.
  **Resetează demo** șterge pe toți cei înscriși live.

Ca să vezi doi fani potriviți în același squad, deschide o fereastră normală și una privată (sau două browsere),
dă aceleași răspunsuri în ambele și apasă **Vreau squad** la același set.

## Ce nu merge local

- **Importul din Spotify**: ascuns fără cheile aplicației Spotify.
- **Modul offline**: doar într-un build de producție (`npm run build && npm start`).

## Oprire

`npx supabase stop` (în `web/`) oprește containerele bazei de date locale.
