import { supabaseAdmin } from "@/lib/supabase/server";
import { fanRatings } from "../ratings";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

// Hidden rating per fan, never shown to fans: crew-mates' "Aș mai merge cu ei" votes and confirmed reports on their messages.
export default async function FansPage() {
  const [{ data: users }, ratingOf] = await Promise.all([
    supabaseAdmin().from("users").select("id, first_name, is_seed"),
    fanRatings(),
  ]);
  const rows = (users ?? [])
    .map(u => ({ ...u, ...ratingOf(u.id) }))
    .sort((a, b) => a.rating - b.rating || a.first_name.localeCompare(b.first_name));

  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Rating ascuns <span className="text-muted">· {rows.length} fani</span></h2>
      <p className="mb-3 text-sm text-muted">Doar organizatorii îl văd. Pornește de la 50: „da” de la colegii de squad +5, „nu” −5, fiecare raport confirmat în Securitate pe mesajele lor (sau pe squad-ul lor, dacă nu ei l-au făcut) −15.</p>
      <table className="w-full text-sm">
        <thead className="text-left text-muted">
          <tr><th className="py-1">Fan</th><th>Rating</th><th>Da</th><th>Nu</th><th>Rapoarte confirmate</th></tr>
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
