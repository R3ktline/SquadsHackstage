import { getFestival, isPast } from "@/lib/crews";
import { beenTo, festivalName } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";

// Your stats: concerts you were at (sets already played), past festivals with a verified ticket (the passport), squads.
// Shown on the profile and drawn on the Instagram story (story/route.tsx).
export async function myStats(userId: string) {
  const db = supabaseAdmin();
  const [{ data: sets }, { data: tickets }, squads, festival] = await Promise.all([
    db.from("set_attendance").select("sets(day, end_time)").eq("user_id", userId),
    db.from("event_tickets").select("event").eq("user_id", userId),
    db.from("crew_members").select("crew_id", { count: "exact", head: true }).eq("user_id", userId),
    getFestival(),
  ]);
  const year = Number(festival.start_date.slice(0, 4));
  const concerts = (sets ?? []).filter(s => s.sets && isPast(s.sets)).length;
  const festivals = new Set((tickets ?? []).filter(t => beenTo(t.event, year)).map(t => festivalName(t.event))).size;
  const squadCount = squads.count ?? 0;
  return [
    [concerts, concerts === 1 ? "concert" : "concerte"],
    [festivals, festivals === 1 ? "festival" : "festivaluri"],
    [squadCount, squadCount === 1 ? "squad" : "squad-uri"],
  ] as const;
}
