import { supabaseAdmin } from "@/lib/supabase/server";

// The formula and the block (below 15) live in Postgres: fan_ratings() in supabase/migrations/20261213150000_fan_rating.sql.
export async function fanRatings() {
  const { data, error } = await supabaseAdmin().rpc("fan_ratings");
  if (error) throw error;
  const byId = new Map(data.map(r => [r.user_id, r]));
  return (id: string) => byId.get(id) ?? { user_id: id, yes: 0, no: 0, reports: 0, rating: 50, blocked: false };
}

// Labels for organizers only; just "Blocat" changes anything for the fan.
export const tier = (r: { rating: number; blocked: boolean }) =>
  r.blocked ? { label: "Blocat", cls: "text-bad font-bold" }
  : r.rating < 35 ? { label: "Sub observație", cls: "text-bad" }
  : r.rating >= 70 ? { label: "De încredere", cls: "text-pink" }
  : { label: "Normal", cls: "text-muted" };
