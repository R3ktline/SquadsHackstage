import { genresByFan, getSets, loadWorld } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import Charts from "./Charts";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

// Anonymous counts only: no names, emails or birth dates leave this function.
export default async function Stats() {
  const db = supabaseAdmin();
  const [w, { data: artists }, { data: sets }, { count: reports }, { data: picks }] = await Promise.all([
    loadWorld(),
    db.from("artists").select("id, name, event"),
    getSets().then(data => ({ data })),
    db.from("reports").select("id", { count: "exact", head: true }),
    db.from("user_artists").select("user_id, artist_id"),
  ]);
  const fans = w.users.filter(u => u.verified).map(u => u.id as string);
  const name = new Map((artists ?? []).map(a => [a.id, a.name]));
  const setById = new Map((sets ?? []).map(s => [s.id, s]));

  const artistCounts = new Map<string, number>();
  for (const id of fans) for (const a of w.artistsOf.get(id) ?? []) artistCounts.set(a, (artistCounts.get(a) ?? 0) + 1);
  const topArtists = [...artistCounts].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, fans]) => ({ name: name.get(id) ?? "?", fans }));

  const days = [...new Set((sets ?? []).map(s => s.day))].sort();
  const byDay = days.map(day => {
    const people = new Set(w.attendance.filter(a => setById.get(a.set_id)?.day === day).map(a => a.user_id));
    return { day: new Date(`${day}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "short", day: "numeric", month: "short" }), share: Math.round((100 * people.size) / Math.max(1, fans.length)) };
  });

  const stageCounts = new Map<string, number>();
  for (const c of w.crews.filter(c => setById.has(c.set_id))) { const stage = setById.get(c.set_id)?.stage ?? "?"; stageCounts.set(stage, (stageCounts.get(stage) ?? 0) + 1); }
  const crewsByStage = [...stageCounts].map(([stage, crews]) => ({ stage, crews }));

  // Targeted announcements: per upcoming event, how many solo fans listen to one of its artists (picked or Spotify).
  // The organizer would send the announcement only to them; here it is a count.
  const eventOf = new Map((artists ?? []).map(a => [a.id, a.event]));
  const verified = new Set(fans);
  const audience = new Map<string, Set<string>>();
  for (const p of picks ?? []) {
    const e = eventOf.get(p.artist_id);
    if (e?.endsWith(" 2027") && verified.has(p.user_id)) (audience.get(e) ?? audience.set(e, new Set()).get(e)!).add(p.user_id);
  }
  // Same audience by genre, Spotify included: who an announcement for a genre would reach.
  const genreCounts = new Map<string, number>();
  for (const [user, gs] of await genresByFan()) if (verified.has(user)) for (const g of gs) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  const byGenre = [...genreCounts].sort((a, b) => b[1] - a[1]);
  const byEvent = [...audience].map(([event, f]) => [event, f.size] as const).sort((a, b) => b[1] - a[1]);

  const kpis = [["Fani solo verificați", fans.length], ["Squad-uri formate", w.crews.length], ["În squad-uri", new Set(w.members.map(m => m.user_id)).size], ["Squad-uri care rămân", w.crews.filter(c => c.permanent).length], ["Rapoarte", reports ?? 0]];
  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Audiența solo</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {kpis.map(([label, value]) => (
          <div key={label} className="card"><div className="text-2xl font-bold">{value}</div><div className="text-xs text-muted">{label}</div></div>
        ))}
      </div>
      <Charts topArtists={topArtists} byDay={byDay} crewsByStage={crewsByStage} />
      <h2 className="mt-8 mb-3 text-lg font-bold">Publicul anunțurilor după gust</h2>
      <p className="mb-3 text-sm text-muted">Fani solo care ascultă artiști de la evenimentele 2027. Un anunț de artist ajunge doar la ei.</p>
      <ul className="divide-y divide-line">
        {byEvent.map(([event, n]) => <li key={event} className="flex justify-between py-2.5"><span>{event}</span><b>{n} fani</b></li>)}
      </ul>
      <h3 className="mt-6 mb-2 font-bold">După gen</h3>
      <ul className="divide-y divide-line">
        {byGenre.map(([genre, n]) => <li key={genre} className="flex justify-between py-2.5"><span>{genre}</span><b>{n} fani</b></li>)}
      </ul>
    </>
  );
}
