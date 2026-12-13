import { fanRating } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

// Hidden rating per fan, never shown to fans: crew-mates' "Aș mai merge cu ei" votes and reports on their messages.
export default async function FansPage() {
  const db = supabaseAdmin();
  const [{ data: users }, { data: members }, { data: votes }, { data: reports }] = await Promise.all([
    db.from("users").select("id, first_name, is_seed"),
    db.from("crew_members").select("crew_id, user_id"),
    db.from("crew_votes").select("crew_id, user_id, again"),
    db.from("reports").select("messages(user_id)").not("message_id", "is", null),
  ]);
  const tally = new Map<string, { yes: number; no: number; reports: number }>();
  const get = (id: string) => tally.get(id) ?? tally.set(id, { yes: 0, no: 0, reports: 0 }).get(id)!;
  // A vote rates every other member of that crew, never the voter.
  for (const v of votes ?? [])
    for (const m of members ?? []) if (m.crew_id === v.crew_id && m.user_id !== v.user_id) get(m.user_id)[v.again ? "yes" : "no"]++;
  for (const r of reports ?? []) {
    const author = (r.messages as unknown as { user_id: string } | null)?.user_id;
    if (author) get(author).reports++;
  }
  const rows = (users ?? [])
    .map(u => { const t = get(u.id); return { ...u, ...t, rating: fanRating(t.yes, t.no, t.reports) }; })
    .sort((a, b) => a.rating - b.rating || a.first_name.localeCompare(b.first_name));

  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Rating ascuns <span className="text-muted">· {rows.length} fani</span></h2>
      <p className="mb-3 text-sm text-muted">Doar organizatorii îl văd. Pornește de la 50: „da” de la colegii de squad +5, „nu” −5, fiecare raport pe mesajele lor −15.</p>
      <table className="w-full text-sm">
        <thead className="text-left text-muted">
          <tr><th className="py-1">Fan</th><th>Rating</th><th>Da</th><th>Nu</th><th>Rapoarte</th></tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className="border-t border-[#333]">
              <td className="py-1.5">{r.first_name}{r.is_seed && <span className="text-muted"> · seed</span>}</td>
              <td className={r.rating < 35 ? "font-bold text-bad" : "font-bold"}>{r.rating}</td>
              <td>{r.yes}</td><td>{r.no}</td><td>{r.reports}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
