import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { claimTicketFor, getMe, joinSeedSquads } from "@/lib/crews";
import { ACCOUNTS } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";

// Entry from the NIBIRU app for a fan already signed in there (?cont=<account>): name, gender and ticket come from
// the account, so they skip the rules and login screens and start at "Despre tine" (which shows the rules).
// shortcut: an account without a fixed code takes a free NIB-10xx ticket from the top (NIB-1010 down, typed codes
// start at NIB-1001), so each demo phone gets its own; anyone opening the link claims one. With real single sign-on
// this reads the account's ticket instead, after checking a signed NIBIRU session.
// redirect() keeps the host the fan opened (request.url can say localhost), so the session cookie still applies.
export async function GET(request: NextRequest) {
  if ((await getMe())?.verified) redirect("/crews");
  const account = ACCOUNTS[request.nextUrl.searchParams.get("cont") ?? "andrei"] ?? ACCOUNTS.andrei;
  let code = account.code;
  if (!code) {
    const { data } = await supabaseAdmin().from("tickets").select("code").like("code", "NIB-10%").is("used_by", null).order("code", { ascending: false }).limit(1).maybeSingle();
    code = data?.code;
  }
  if (!code) redirect("/crews");
  const error = await claimTicketFor(code, account.first_name, account.email, { gender: account.gender });
  // The fan is whoever now holds the ticket (getAuthUserId is cached from before the sign-in above).
  const db = supabaseAdmin();
  const userId = !error && (await db.from("tickets").select("used_by").eq("code", code).single()).data?.used_by;
  if (userId && account.been?.length) await db.from("event_tickets").upsert(account.been.map(event => ({ user_id: userId, event })), { ignoreDuplicates: true });
  if (userId) await joinSeedSquads(code, account.squads ?? []);
  redirect(error ? "/crews" : "/crews/profile");
}
