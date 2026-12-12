import { loadWorld } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import Charts from "./Charts";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

// Anonymous counts only: no names, emails or birth dates leave this function.
export default async function Stats() {
  const db = supabaseAdmin();
  const [w, { data: artists }, { data: sets }, { count: reports }] = await Promise.all([
    loadWorld(),
    db.from("artists").select("id, name"),
    db.from("sets").select("id, day, stage"),
    db.from("reports").select("id", { count: "exact", head: true }),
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
  for (const c of w.crews) { const stage = setById.get(c.set_id)?.stage ?? "?"; stageCounts.set(stage, (stageCounts.get(stage) ?? 0) + 1); }
  const crewsByStage = [...stageCounts].map(([stage, crews]) => ({ stage, crews }));

  const kpis = [["Fani solo verificați", fans.length], ["Squad-uri formate", w.crews.length], ["În squad-uri", new Set(w.members.map(m => m.user_id)).size], ["Rapoarte", reports ?? 0]];
  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Audiența solo</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map(([label, value]) => (
          <div key={label} className="card"><div className="text-2xl font-bold">{value}</div><div className="text-xs text-muted">{label}</div></div>
        ))}
      </div>
      <Charts topArtists={topArtists} byDay={byDay} crewsByStage={crewsByStage} />
    </>
  );
}
