// Server-only data access for NIBIRU Crews. Every function checks who the fan is from the session cookie,
// then reads or writes with the service-role client.
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseAdmin, supabaseServer } from "./supabase/server";
import { ageOn, assign, meetTime, type Fan, type Gender } from "./matching";

const must = <R extends { data: unknown; error: unknown }>(r: R): NonNullable<R["data"]> => {
  if (r.error) throw r.error;
  return r.data as NonNullable<R["data"]>;
};

export const getFestival = cache(async () =>
  must(await supabaseAdmin().from("festivals").select("*").order("start_date").limit(1).single()));

export const getAuthUserId = cache(async () => {
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user?.id ?? null;
});

export const getMe = cache(async () => {
  const id = await getAuthUserId();
  if (!id) return null;
  const db = supabaseAdmin();
  const [user, picks, festival] = await Promise.all([
    db.from("users").select("*").eq("id", id).maybeSingle().then(must),
    db.from("user_artists").select("artist_id, source").eq("user_id", id).then(must),
    getFestival(),
  ]);
  if (!user) return null;
  const age = ageOn(user.birth_date, festival.start_date);
  return { ...user, age, adult: age >= 18, picks: picks as { artist_id: string; source: string }[] };
});
export type Me = NonNullable<Awaited<ReturnType<typeof getMe>>>;

const profileDone = (u: { gender: string | null; party_style: string | null; fan_level: number | null }) =>
  Boolean(u.gender && u.party_style && u.fan_level);

// Each screen needs the steps before it. Under-18 fans only ever get the lineup.
export async function requireStep(step: "conduct" | "profile" | "artists" | "lineup" | "crew"): Promise<Me> {
  const me = await getMe();
  if (!me?.verified) redirect("/crews");
  if (!me.adult) {
    if (step !== "lineup") redirect("/crews/lineup");
    return me;
  }
  if (step === "conduct") return me;
  if (!me.agreed_conduct) redirect("/crews/conduct");
  if (step === "profile") return me;
  if (!profileDone(me)) redirect("/crews/profile");
  if (step === "artists") return me;
  if (me.picks.length < 3) redirect("/crews/artists");
  return me;
}

// shortcut: loads every fan of the festival per call; fine for a demo with a few hundred fans, query per set beyond that.
export async function loadWorld() {
  const db = supabaseAdmin();
  const [festival, users, picks, attendance, crews, members] = await Promise.all([
    getFestival(),
    db.from("users").select("id, first_name, birth_date, gender, women_only, party_style, fan_level, verified, agreed_conduct").then(must),
    db.from("user_artists").select("user_id, artist_id").then(must),
    db.from("set_attendance").select("user_id, set_id, created_at").then(must),
    db.from("crews").select("id, set_id, size_limit, meet_time, meet_point_id").then(must),
    db.from("crew_members").select("crew_id, user_id, set_id").then(must),
  ]);
  const artistsOf = new Map<string, Set<string>>();
  for (const p of picks) {
    if (!artistsOf.has(p.user_id)) artistsOf.set(p.user_id, new Set());
    artistsOf.get(p.user_id)!.add(p.artist_id);
  }
  const userById = new Map(users.map(u => [u.id as string, u]));
  const goingAt = new Map(attendance.map(a => [`${a.user_id}:${a.set_id}`, Date.parse(a.created_at)]));
  const age = (id: string) => ageOn(userById.get(id)!.birth_date, festival.start_date);

  const fan = (id: string, setId = ""): Fan => {
    const u = userById.get(id)!;
    return {
      id, artists: artistsOf.get(id) ?? new Set(), goingAt: goingAt.get(`${id}:${setId}`) ?? 0, age: age(id),
      gender: (u.gender ?? "x") as Gender, womenOnly: u.women_only, party: (u.party_style ?? "chill") as Fan["party"], fanLevel: u.fan_level ?? 3,
    };
  };
  // Who may be matched: verified ticket, 18+, agreed to the code of conduct, profile and 3+ artists.
  const eligible = (id: string) => {
    const u = userById.get(id);
    return Boolean(u?.verified && u.agreed_conduct && profileDone(u) && age(id) >= 18 && (artistsOf.get(id)?.size ?? 0) >= 3);
  };
  const crewMembers = (crewId: string) => members.filter(m => m.crew_id === crewId).map(m => m.user_id as string);
  return { festival, users, userById, attendance, crews, members, artistsOf, fan, eligible, crewMembers, age };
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

export const isMember = async (crewId: string, userId: string) =>
  Boolean(must(await supabaseAdmin().from("crew_members").select("user_id").eq("crew_id", crewId).eq("user_id", userId).maybeSingle()));
