import { fanRating } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";

export type Tally = { yes: number; no: number; reports: number; rating: number };

// Hidden rating per fan id: crew-mates' "Aș mai merge cu ei" votes and reports on their messages that an organizer confirmed.
export async function fanRatings() {
  const db = supabaseAdmin();
  const [{ data: members }, { data: votes }, { data: reports }] = await Promise.all([
    db.from("crew_members").select("crew_id, user_id"),
    db.from("crew_votes").select("crew_id, user_id, again"),
    db.from("reports").select("crew_id, reporter_id, messages(user_id)").eq("status", "confirmed"),
  ]);
  const tally = new Map<string, Tally>();
  const get = (id: string) => tally.get(id) ?? tally.set(id, { yes: 0, no: 0, reports: 0, rating: 0 }).get(id)!;
  // A vote rates every other member of that crew, never the voter.
  for (const v of votes ?? [])
    for (const m of members ?? []) if (m.crew_id === v.crew_id && m.user_id !== v.user_id) get(m.user_id)[v.again ? "yes" : "no"]++;
  for (const r of reports ?? []) {
    const author = (r.messages as unknown as { user_id: string } | null)?.user_id;
    if (author) get(author).reports++;
    // A whole-squad report (no message) counts against every member except the reporter.
    else for (const m of members ?? []) if (m.crew_id === r.crew_id && m.user_id !== r.reporter_id) get(m.user_id).reports++;
  }
  for (const t of tally.values()) t.rating = fanRating(t.yes, t.no, t.reports);
  return (id: string) => tally.get(id) ?? { yes: 0, no: 0, reports: 0, rating: fanRating(0, 0, 0) };
}
