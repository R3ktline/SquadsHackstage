# NIBIRU Crews – Hackathon Spec

Dec 11, 2026 · @Someone

## Product decision

We build a new, standalone web app branded for NIBIRU, designed as one self-contained "Crews" modoule that could later sit inside the official festival app. We have no access to the real Beach, Please! app, so integration is shown as the vision, not built.

**One-liner:** NIBIRU Crews helps fans who would otherwise go alone meet people with the same music taste, in small, safe groups at the festival.

**Why standalone for the demo:**

- We control the whole experience and can demo it on any phone through a link.
- A mobile-first web app needs no app store and installs nothing.
- The module keeps its own branding light (NIBIRU colours, festival logo) so judges can picture it as a tab in their app.

**Goals for the demo:**

1. Show a fan going from "I'm alone" to "I have a crew and a meet point" in under 2 minutes.
2. Show safety visibly: verified ticket, 18+, groups only, report to security.
3. Show organizers what they gain: a stats screen of what solo attendees listen to.

## Scope

The demo covers one festival (Beach, Please!) and one user journey, plus one organizer screen. Everything outside the journey is faked or left out.

| Part | In the demo | How |
| --- | --- | --- |
| Ticket verification | Yes | Ticket code checked against a list of fake valid codes |
| Age check (18+) | Yes | Birth date on the ticket record; under 18 is blocked from matching |
| Artist picker | Yes | Real Beach, Please! lineup |
| Spotify import | Optional | Only if time remains after hour 14; Development Mode allows 5 users, enough for the demo |
| Matching and crews | Yes | Real logic on seed users |
| Meet points | Yes | Fixed list per stage, shown with a time |
| Group chat | Yes | Realtime between two phones |
| Report to security | Yes | Saved to a security list in the admin screen |
| Organizer stats | Yes | Aggregated, anonymous numbers from seed data |
| Other festivals, payments, real ticketing, push notifications, native app | No | Mentioned as vision in the pitch |

In the pitch, say plainly what is faked: "In production this connects to the ticketing system."

## Tech stack and rules for AI tools

Default stack: Next.js (React, TypeScript) with Tailwind, Supabase for auth, Postgres and realtime chat, deployed on Vercel. Swap any part for one the developer already knows; familiarity beats the "best" tool in 24 hours.

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js + Tailwind, mobile-first | One codebase, runs in any phone browser |
| Backend and database | Supabase (Postgres) | Tables, auth and row-level security without writing a server |
| Realtime chat | Supabase Realtime | Messages appear on both phones without polling |
| Matching | A server function in TypeScript | Simple, about 30 lines, easy to explain |
| Charts (organizer screen) | Recharts | Quick bar and pie charts from query results |
| Hosting | Vercel | Deploy from git in minutes, public link for judges |

**Rules to paste into every AI session:**

- Build only what this spec describes; ask before adding a library.
- One feature per prompt, naming the table and screen it touches.
- Mobile-first layouts, max width 430 px, large tap targets.
- All copy in English (or Romanian, decided once), taken from the copy list.
- No private one-on-one messages, no location sharing, anywhere.
- Commit to git after every working feature.

## Screens

The fan journey is six screens in a straight line, plus two admin screens for the organizer.

1. **Welcome and ticket check.** Name, email, ticket code. The app looks up the code; a valid code reads the birth date and shows a badge "Verified ticket holder · 18+". Wrong code: "We couldn't find this ticket." Under 18: "You can use the lineup, but crews are 18+ only."
2. **Code of conduct.** Five short rules and an "I agree" button. Required before matching.
3. **Pick your artists.** Grid of lineup artists with photos or initials; pick at least 3. Optional button "Import from Spotify" pre-selects artists from the user's top artists.
4. **Your lineup.** Sets by day and stage, sorted by a match score; each set has "I'm going". Shows how many people with similar taste are going.
5. **Your crew for a set.** The crew (3–5 people) with first names, age range and shared artists, the meet point and meet time (for example "Main Stage meet point, next to the info booth, 21:30"), and buttons "Join crew" and "Leave". If no crew fits: "Closest matches" list.
6. **Crew chat.** Group chat only, with a report button on every message and in the header. Reporting asks for a reason and confirms "Sent to festival security".

**Admin screens (organizer):**

- **Security inbox:** list of reports with reason, crew, time and the reported message.
- **Audience stats:** top artists among solo attendees, share of solo attendees per festival day, crews formed per stage. Anonymous counts only, no names.

## Data model

Twelve Postgres tables in Supabase cover the whole demo.

| Table | Fields | Notes |
| --- | --- | --- |
| tickets | code, holder\_name, birth\_date, festival\_id, used\_by | Fake valid codes; used\_by links to a user once claimed |
| users | id, first\_name, birth\_date, verified, agreed\_conduct, is\_seed | is\_seed marks fake users |
| festivals | id, name, start\_date, end\_date | Only Beach, Please! in the demo |
| artists | id, name, genre, image\_url, spotify\_id | From the lineup spreadsheet |
| sets | id, festival\_id, artist\_id, stage, day, start\_time, end\_time | One row per performance |
| meet\_points | id, festival\_id, stage, label | For example "Main Stage, next to the info booth" |
| user\_artists | user\_id, artist\_id, source | source = picked or spotify |
| set\_attendance | user\_id, set\_id | "I'm going" |
| crews | id, set\_id, meet\_point\_id, meet\_time, size\_limit | size\_limit 5 |
| crew\_members | crew\_id, user\_id, joined\_at | One crew per user per set |
| messages | id, crew\_id, user\_id, body, created\_at | Crew chat |
| reports | id, crew\_id, message\_id, reporter\_id, reason, created\_at, status | Shown in the security inbox |

Row-level security: users read only their own crews' members and messages; nobody reads another user's birth date or email.

## Matching and crew rules

Matching scores taste overlap between two people, gives extra weight to rarer shared artists, and fills crews of up to 5 per set.

**Taste similarity** between users with artist sets A and B (Jaccard index):

```latex
J(A, B) = \frac{|A \cap B|}{|A \cup B|}
```

**Weighted version** (stretch goal): each shared artist counts by rarity, where n\_a is how many users picked artist a:

```latex
S(A, B) = \frac{\sum_{a \in A \cap B} \frac{1}{\log(1 + n_a)}}{\sum_{a \in A \cup B} \frac{1}{\log(1 + n_a)}}
```

**Crew building for one set:**

1. Take everyone marked "I'm going" for the set who is verified, 18+ and agreed to the code of conduct.
2. Start a crew with the user who has no crew yet; add the person with the highest average score to current members.
3. Stop at 5 members, then start the next crew. Crews of 2 merge into the closest crew if it has room.
4. Each crew gets the meet point of the set's stage and a meet time 30 minutes before the set.

**Edge cases:**

- No one shares an artist: show the 3 closest users by score as "Closest matches".
- A user leaves: the crew stays if 2 or more remain.
- One crew per user per set; a user can be in crews for different sets.
- Ties: earliest "I'm going" wins.

## Safety rules

Safety is enforced in the app's logic, not just in the terms, so the demo can show each rule live.

| Rule | How it is enforced | Shown in demo |
| --- | --- | --- |
| Only ticket holders | Matching requires a claimed, valid ticket code | Badge on profile |
| 18+ only for crews | Birth date from the ticket; under 18 sees the lineup only | Log in as a 17-year-old, get blocked |
| Groups, not one-on-one | Crews need 3–5 members; no private messages exist | Crew screen |
| Public meet points | Only fixed points on the festival grounds, near info booths or security | Meet point on crew screen |
| Moderated chat | Report button on every message; reports go to the security inbox | Report a message live |
| Code of conduct | Must agree before matching | Onboarding screen |
| No location sharing | The app never asks for location | Mentioned in pitch |
| Minimal data | Store only matching data; organizer sees anonymous counts | Stats screen has no names |

Optional extra if time allows: women-only crews, chosen in the profile.

## Seed data

The non-technical teammate prepares all seed data before the hackathon, with AI help, as CSV files ready to import into Supabase.

| File | Rows | Content |
| --- | --- | --- |
| artists.csv | 30–40 | Beach, Please! lineup: name, genre, image link |
| sets.csv | 30–40 | Artist, stage, day, start and end time |
| meet\_points.csv | 1 per stage | Stage and a short label near an info booth or security |
| users.csv | 80 | Romanian first names, birth dates (5 of them under 18), 4–10 favourite artists each, a mix of genres |
| tickets.csv | 90 | Codes for all seed users plus 10 free codes for live demo accounts |
| messages.csv | 15–20 | A few realistic crew chat lines so chats aren't empty |

Make sure seed tastes form clear clusters within the lineup (for example Romanian rap, US rap, trap, drill) so matching visibly groups like with like. Keep 3 demo accounts ready: one Romanian rap fan, one US trap fan, one 17-year-old.

## Demo script and acceptance tests

The live demo runs in 2–3 minutes on two phones, and every step below must pass 3 times in a row before the hackathon ends.

**Demo script:**

1. Phone A: enter ticket code, see "Verified ticket holder · 18+".
2. Agree to the code of conduct.
3. Pick 5 artists (or import from Spotify).
4. Open Your lineup, tap "I'm going" on one headliner set.
5. See the crew of 4, shared artists, and the meet point with time. Join.
6. Phone B (another member) sends a message; it appears on phone A.
7. Report a message on phone A; switch to the Security inbox and show it arrived.
8. Show the Audience stats screen.
9. Optional: log in as the 17-year-old and show crews are blocked.

**Acceptance tests:**

- [ ] Two Romanian rap fans land in the same crew; the US trap fan does not.
- [ ] Wrong ticket code is rejected.
- [ ] 17-year-old can see the lineup but cannot join a crew.
- [ ] A message appears on the second phone within 2 seconds.
- [ ] A report shows up in the Security inbox.
- [ ] With airplane mode on, the crew screen and meet point stay visible.
- [ ] A user with only niche artists sees "Closest matches", not an empty screen.
- [ ] Stats screen shows no names or personal data.
- [ ] The non-technical teammate runs the full script alone without help.

## Build order

A full working demo must exist by hour 12, and the draft submission (deployed link, slides v1, a short demo video) must be ready by hour 17, so it only needs sending in the hour 20–22 window after sleep.

| Hours | Developer | Non-technical teammate |
| --- | --- | --- |
| 0–1 | Project setup, tables, import seed CSVs | Screen designs from this spec with an AI UI tool |
| 1–5 | Ticket check, code of conduct, artist picker, lineup with "I'm going" | Build the Audience stats screen with AI as a separate page |
| 5–9 | Matching, crews, meet points; test with the 3 demo accounts | Test each finished screen on a phone, log bugs; start slides |
| 9–12 | Crew chat, report button, Security inbox | Write the demo script word for word |
| 12–14 | First full demo run together; fix what breaks; deploy | Same |
| 14–17 | **Draft package:** stable deploy, demo accounts, fix blocking bugs | **Draft package:** slides v1, record a 1–2 min demo video, write the submission text |
| 17–20 | Sleep | Sleep |
| 20–22 | **Submit the draft** first thing, then extras in order: Spotify import, weighted matching, polish | **Submit the draft** with the developer, then rehearse the pitch |
| 22–24 | Feature freeze: bug fixes only, final run-throughs on two phones | Final slides, final timed rehearsals, re-record backup video if the app changed |

**If time runs short, cut in this order:**

1. Spotify import
2. Weighted matching (keep plain Jaccard)
3. Women-only crews
4. Realtime chat (show a static chat with a working report button)

Never cut: ticket check and 18+, crew screen with meet point, report to security.
