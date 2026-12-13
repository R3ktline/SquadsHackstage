// Server-only data access for NIBIRU Crews. Every function checks who the fan is from the session cookie,
// then reads or writes with the service-role client.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseAdmin, supabaseServer } from "./supabase/server";
import { ageOn, assign, atEvent, beenTo, festivalName, meetTime, pickArrivals, type Fan, type Gender } from "./matching";
import { hasTicketFor, ticketedEvents } from "./nibiru";
import { getBrand } from "./brand";

const must = <R extends { data: unknown; error: unknown }>(r: R): NonNullable<R["data"]> => {
  if (r.error) throw r.error;
  return r.data as NonNullable<R["data"]>;
};

// The festival of the app the fan opened (see brand.ts): every lineup, crew and stat below is scoped to its sets.
export const getFestival = cache(async () =>
  must(await supabaseAdmin().from("festivals").select("*").eq("brand", (await getBrand()).key).order("start_date").limit(1).single()));

// This festival's sets with their artist; event: the set's own event (Squads), else the artist's (NIBIRU).
export const getSets = cache(async () =>
  must(await supabaseAdmin().from("sets").select("id, stage, day, start_time, end_time, artist_id, event, artists(name, image_url, event, genre)").eq("festival_id", (await getFestival()).id)));

export const getAuthUserId = cache(async () => {
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user?.id ?? null;
});

// The event a set belongs to: its own (Squads: "Club Night"), else its artist's (NIBIRU).
export const eventOfSet = (s: { event: string | null; artists: unknown }) => s.event ?? (s.artists as { event: string | null } | null)?.event ?? null;

// Whether the fan may ask for a squad at a set of this event. NIBIRU: its account rules (nibiru.ts). Squads: a ticket
// for that very event (event_tickets, bought on /crews/bilet); the SQD code only opens the account and proves the age.
export const holdsTicket = (hosted: boolean, email: string | null, event: string | null, events: Set<string>) =>
  hosted ? hasTicketFor(email, event, events) : event !== null && events.has(event);

// Artists with a set this year. The rest of the artists table played at past Beach, Please! and NIBIRU events.
export const getLineupIds = cache(async () =>
  new Set((await getSets()).map(s => s.artist_id)));

export const getMe = cache(async () => {
  const id = await getAuthUserId();
  if (!id) return null;
  const db = supabaseAdmin();
  const [user, picks, festival, lineup, said] = await Promise.all([
    db.from("users").select("*").eq("id", id).maybeSingle().then(must),
    db.from("user_artists").select("artist_id, source").eq("user_id", id).then(must),
    getFestival(),
    getLineupIds(),
    db.from("messages").select("id").eq("user_id", id).limit(1).then(must),
  ]);
  if (!user) return null;
  const age = ageOn(user.birth_date, festival.start_date);
  // Only lineup artists (with a set this year) count towards the 3 picks; past artists are wider taste.
  const lineupPicks = picks.filter(p => lineup.has(p.artist_id)).length;
  // Onboarded once you've written in a crew chat (the last step), or once you've left the flow for the hub (see
  // LeftOnboarding): from then on the screens drop the step bars.
  const leftFlow = (await cookies()).get("crews_hub")?.value === id;
  return { ...user, age, adult: age >= 18, lineupPicks, onboarded: said.length > 0 || leftFlow, picks: picks as { artist_id: string; source: string }[] };
});
export type Me = NonNullable<Awaited<ReturnType<typeof getMe>>>;

// A local account for someone without a ticket: an anonymous session and an unverified users row, so artists,
// the Spotify import and its history are kept. claimTicketFor upgrades this same row (same id) when a ticket comes.
// shortcut: placeholder birth date (the column is not null); the ticket's date replaces it, and nothing reads the age
// of an unverified fan. Make birth_date nullable if unverified fans ever get age-based features.
export async function ensureGuest(): Promise<string | null> {
  const me = await getMe();
  if (me) return me.id;
  let id = await getAuthUserId();
  if (!id) {
    const { data, error } = await (await supabaseServer()).auth.signInAnonymously();
    if (error || !data.user) return null;
    id = data.user.id;
  }
  const { error } = await supabaseAdmin().from("users").upsert({ id, first_name: "", birth_date: "2000-01-01", verified: false }, { ignoreDuplicates: true });
  return error ? null : id;
}

const profileDone = (u: { gender: string | null; party_style: string | null; fan_level: number | null }) =>
  Boolean(u.gender && u.party_style && u.fan_level);

// Each screen needs the steps before it. Under-18 fans only ever get the lineup. Fans who came from their NIBIRU
// account skip the rules screen, so "Despre tine" also asks them to accept the rules.
export async function requireStep(step: "profile" | "artists" | "lineup" | "crew"): Promise<Me> {
  const me = await getMe();
  if (!me?.verified) redirect("/crews");
  if (!me.adult) {
    if (step !== "lineup") redirect("/crews/lineup");
    return me;
  }
  if (step === "profile") return me;
  if (!me.agreed_conduct || !profileDone(me)) redirect("/crews/profile");
  if (step === "artists") return me;
  if (me.lineupPicks < 3) redirect("/crews/artists");
  return me;
}

// Demo: this browser's live fan is removed (their ticket is free again) and signed out. Seed fans are never touched.
// Used by the NIBIRU mock's presets and when switching apps on "/", so each app starts at its own login.
export async function removeLiveFan() {
  const id = await getAuthUserId();
  if (!id) return;
  const db = supabaseAdmin();
  await db.from("users").delete().eq("id", id).eq("is_seed", false);
  await (await supabaseServer()).auth.signOut();
  await db.auth.admin.deleteUser(id);
}

// Claims a ticket for the signed-in fan (signing in anonymously if needed). Returns an error message, or null.
export async function claimTicketFor(code: string, firstName: string, email: string | null, extra: { agreed_conduct?: true; gender?: string }) {
  const db = supabaseAdmin();
  const { data: ticket } = await db.from("tickets").select("code, birth_date, used_by, festival_id").eq("code", code).maybeSingle();
  // A ticket only opens the app it was sold for (a NIBIRU code doesn't sign you into Squads, and back).
  if (!ticket || ticket.festival_id !== (await getFestival()).id) return "Nu am găsit acest bilet. Verifică codul și încearcă din nou.";

  let userId = await getAuthUserId();
  if (!userId) {
    const { data, error } = await (await supabaseServer()).auth.signInAnonymously();
    if (error || !data.user) return "Nu am putut porni sesiunea. Încearcă din nou.";
    userId = data.user.id;
  }
  if (ticket.used_by && ticket.used_by !== userId) return "Acest bilet este deja folosit pe alt telefon.";

  // The birth date comes from the ticket record, never from the fan.
  const { error } = await db.from("users").upsert({
    id: userId, first_name: firstName, email, birth_date: ticket.birth_date, verified: true, ...extra,
  });
  if (error) return "Nu am putut salva profilul. Încearcă din nou.";
  const claim = await db.from("tickets").update({ used_by: userId }).eq("code", code).or(`used_by.is.null,used_by.eq.${userId}`).select("code");
  if (!claim.data?.length) return "Acest bilet este deja folosit pe alt telefon.";
  return null;
}

// shortcut: loads every fan of the festival per call; fine for a demo with a few hundred fans, query per set beyond that.
export async function loadWorld() {
  const db = supabaseAdmin();
  const [festival, users, picks, attendance, crews, members, sets, catalog, spotify, eventTickets, leaves, ratings] = await Promise.all([
    getFestival(),
    db.from("users").select("id, first_name, birth_date, gender, women_only, party_style, fan_level, verified, agreed_conduct, is_seed").then(must),
    db.from("user_artists").select("user_id, artist_id").then(must),
    db.from("set_attendance").select("user_id, set_id, created_at, simulated, women_only").then(must),
    db.from("crews").select("id, set_id, size_limit, meet_time, meet_point_id, permanent").then(must),
    db.from("crew_members").select("crew_id, user_id, set_id, joined_at").then(must),
    getSets(),
    db.from("artists").select("id, genre").then(must),
    db.from("user_spotify_artists").select("user_id, spotify_id, genre").then(must),
    db.from("event_tickets").select("user_id, event").then(must),
    db.from("crew_leaves").select("user_id, crew_id").then(must),
    db.rpc("fan_ratings").then(must),
  ]);
  // Hidden rating below 15 (confirmed reports, "nu" votes): no new squads. See fan_ratings() in the migrations.
  const blockedIds = new Set(ratings.filter(r => r.blocked).map(r => r.user_id));
  const blocked = (id: string) => blockedIds.has(id);
  const artistOfSet = new Map(sets.map(s => [s.id, s.artist_id]));
  // artistsOf: lineup picks (full weight). tasteOf: past artists, their genres and Spotify artists outside the catalog
  // (counts less, see TASTE_WEIGHT). Lineup picks add no genre, so cross-genre fans still stay under MIN_SCORE.
  const inLineup = new Set(sets.map(s => s.artist_id));
  const genreOf = new Map(catalog.map(a => [a.id, a.genre]));
  const artistsOf = new Map<string, Set<string>>(), tasteOf = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, user: string, v: string) => (m.get(user) ?? m.set(user, new Set()).get(user)!).add(v);
  for (const p of picks) {
    if (inLineup.has(p.artist_id)) { add(artistsOf, p.user_id, p.artist_id); continue; }
    add(tasteOf, p.user_id, p.artist_id);
    add(tasteOf, p.user_id, `g:${genreOf.get(p.artist_id)}`);
  }
  for (const s of spotify) { add(tasteOf, s.user_id, `sp:${s.spotify_id}`); if (s.genre) add(tasteOf, s.user_id, `g:${s.genre}`); }
  // Festival passport: festivals you've been to (any past edition) count as wider taste, and show as tags in the crew.
  const beenOf = new Map<string, Set<string>>();
  const year = Number(festival.start_date.slice(0, 4));
  for (const t of eventTickets) if (beenTo(t.event, year)) {
    add(beenOf, t.user_id, festivalName(t.event));
    add(tasteOf, t.user_id, `ev:${festivalName(t.event)}`);
  }
  const leftOf = new Map<string, Set<string>>();
  for (const l of leaves) add(leftOf, l.user_id, l.crew_id);
  const userById = new Map(users.map(u => [u.id as string, u]));
  const goingAt = new Map(attendance.map(a => [`${a.user_id}:${a.set_id}`, Date.parse(a.created_at)]));
  const womenOnlyAt = new Map(attendance.map(a => [`${a.user_id}:${a.set_id}`, a.women_only]));
  const age = (id: string) => ageOn(userById.get(id)!.birth_date, festival.start_date);

  // With a setId the fan is seen "at that concert": the set's artist counts as shared taste.
  const fan = (id: string, setId = ""): Fan => {
    const u = userById.get(id)!;
    const f: Fan = {
      id, artists: artistsOf.get(id) ?? new Set(), taste: tasteOf.get(id), goingAt: goingAt.get(`${id}:${setId}`) ?? 0, age: age(id),
      gender: (u.gender ?? "x") as Gender, womenOnly: u.gender === "f" && (womenOnlyAt.get(`${id}:${setId}`) ?? u.women_only), party: (u.party_style ?? "chill") as Fan["party"], fanLevel: u.fan_level ?? 3,
      left: leftOf.get(id),
    };
    return artistOfSet.has(setId) ? atEvent(f, artistOfSet.get(setId)!) : f;
  };
  // Who may be matched: verified ticket, 18+, agreed to the code of conduct, profile and 3+ lineup artists.
  const eligible = (id: string) => {
    const u = userById.get(id);
    return Boolean(u?.verified && !blocked(id) && u.agreed_conduct && profileDone(u) && age(id) >= 18 && (artistsOf.get(id)?.size ?? 0) >= 3);
  };
  const crewMembers = (crewId: string) => members.filter(m => m.crew_id === crewId).map(m => m.user_id as string);
  return { festival, users, userById, attendance, crews, members, artistsOf, beenOf, fan, eligible, blocked, crewMembers, age };
}

// Places everyone waiting for a crew at this set: into crews with room first, then into new crews.
export async function runAssignment(setId: string) {
  const w = await loadWorld();
  const db = supabaseAdmin();
  const placed = new Set(w.members.filter(m => m.set_id === setId).map(m => m.user_id));
  const waiting = w.attendance
    .filter(a => a.set_id === setId && !placed.has(a.user_id) && w.eligible(a.user_id))
    .map(a => w.fan(a.user_id, setId));
  if (!waiting.length) return;
  const crews = w.crews
    .filter(c => c.set_id === setId)
    .map(c => ({ id: c.id as string, limit: c.size_limit as number, members: w.crewMembers(c.id).map(id => w.fan(id, setId)) }));
  const { joins, created } = assign(waiting, crews);

  const rows = [...joins].map(([user_id, crew_id]) => ({ crew_id, user_id, set_id: setId }));
  if (created.length) {
    const set = must(await db.from("sets").select("stage, start_time, festival_id").eq("id", setId).single());
    const mp = must(await db.from("meet_points").select("id").eq("festival_id", set.festival_id).eq("stage", set.stage).single());
    for (const c of created) {
      const crew = must(await db.from("crews").insert({ set_id: setId, meet_point_id: mp.id, meet_time: meetTime(set.start_time) }).select("id").single());
      rows.push(...c.map(f => ({ crew_id: crew.id, user_id: f.id, set_id: setId })));
    }
  }
  // shortcut: row by row so a parallel assignment (already placed, crew just filled) skips one fan instead of failing all;
  // move into one Postgres function with a lock if crews get busy.
  for (const row of rows) await db.from("crew_members").insert(row);
}

// Assignment runs in rounds: each waiting fan's page asks for a round every few seconds (see WaitForCrew).
// shortcut: rounds are triggered by waiting fans' open pages; in production run runAssignment from a cron as well.
export const ROUND_MS = 4000;
const MAX_ARRIVALS_PER_SET = 12;

export async function assignmentRound(setId: string, userId: string) {
  const db = supabaseAdmin();
  const { data: mine } = await db.from("set_attendance").select("created_at").eq("user_id", userId).eq("set_id", setId).maybeSingle();
  if (!mine || Date.now() - Date.parse(mine.created_at) < ROUND_MS) return;
  await runAssignment(setId);
  if (process.env.DEMO_ARRIVALS !== "1") return;

  // Demo only: a festival has thousands of fans, the seed has 80. While someone still waits, the two most
  // compatible seed fans "arrive" and ask for a crew at this set; the next round can then place them together.
  const w = await loadWorld();
  if (w.members.some(m => m.set_id === setId && m.user_id === userId)) return;
  const here = w.attendance.filter(a => a.set_id === setId);
  if (here.filter(a => a.simulated).length >= MAX_ARRIVALS_PER_SET) return;
  const asking = new Set(here.map(a => a.user_id));
  const pool = w.users.filter(u => u.is_seed && !asking.has(u.id) && w.eligible(u.id)).map(u => w.fan(u.id, setId));
  const next = pickArrivals(w.fan(userId, setId), pool);
  if (next.length) await db.from("set_attendance").insert(next.map(f => ({ user_id: f.id, set_id: setId, simulated: true })));
}

export const isMember = async (crewId: string, userId: string) =>
  Boolean(must(await supabaseAdmin().from("crew_members").select("user_id").eq("crew_id", crewId).eq("user_id", userId).maybeSingle()));

// A set is over once its end time has passed (festival time, Bucharest). DEMO_NOW ("2027-08-28 12:00") moves "now"
// for the demo, so some crews are already past and others still ahead.
export const isPast = (set: { day: string; end_time: string }) => `${set.day} ${set.end_time.slice(0, 5)}` < now();
// "2027-08-28 21:30": festival time now (or DEMO_NOW).
export const now = () => process.env.DEMO_NOW || new Date().toLocaleString("sv-SE", { timeZone: "Europe/Bucharest" }).slice(0, 16);

// Tickets each fan holds for other NIBIRU events: from event_tickets, plus the demo NIBIRU accounts' tickets.
export async function eventsOf(userIds: string[]) {
  const db = supabaseAdmin();
  const [rows, users] = await Promise.all([
    db.from("event_tickets").select("user_id, event").in("user_id", userIds).then(must),
    db.from("users").select("id, email").in("id", userIds).then(must),
  ]);
  const out = new Map(userIds.map(id => [id, new Set<string>()]));
  for (const r of rows) out.get(r.user_id)!.add(r.event);
  for (const u of users) for (const e of ticketedEvents(u.email)) out.get(u.id)!.add(e);
  return out;
}

// Genres per fan, for announcements by taste: the genre of every artist they picked (lineup, past, from Spotify) plus
// the genre kept for Spotify artists outside the catalog.
// shortcut: reads every fan's picks; fine for the demo, move to a SQL view when fans number in the thousands.
export async function genresByFan() {
  const db = supabaseAdmin();
  const [picks, catalog, spotify] = await Promise.all([
    db.from("user_artists").select("user_id, artist_id").then(must),
    db.from("artists").select("id, genre").then(must),
    db.from("user_spotify_artists").select("user_id, genre").not("genre", "is", null).then(must),
  ]);
  const genreOf = new Map(catalog.map(a => [a.id, a.genre]));
  const out = new Map<string, Set<string>>();
  const add = (user: string, g: string) => (out.get(user) ?? out.set(user, new Set()).get(user)!).add(g);
  for (const p of picks) add(p.user_id, genreOf.get(p.artist_id)!);
  for (const s of spotify) add(s.user_id, s.genre!);
  return out;
}
