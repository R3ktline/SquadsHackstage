import { revalidatePath } from "next/cache";
import { getFestival, getMe } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";

// "Activează bilet" on an event page in the NIBIRU app mock: the ticket just bought there is linked to the fan's Crews
// profile, so they can ask for a squad at that event's sets. Then back to the lineup.
// shortcut: no payment or ticket check, the demo trusts the button; with real single sign-on the shop's order says it.
// 303 with a relative Location keeps the host the fan opened (request.url can say localhost), like the login route.
const to = (path: string) => new Response(null, { status: 303, headers: { Location: path } });

export async function POST(request: Request) {
  const me = await getMe();
  if (!me?.verified) return to("/crews");
  const event = String((await request.formData()).get("event") ?? "");
  // Only an event that has sets this year: the fan chooses which one, never what it covers.
  const year = new Date((await getFestival()).start_date).getFullYear();
  const { data: known } = await supabaseAdmin().from("artists").select("id").eq("event", event).like("event", `% ${year}`).limit(1);
  if (!known?.length) return to("/crews/lineup");
  await supabaseAdmin().from("event_tickets").upsert({ user_id: me.id, event }, { ignoreDuplicates: true });
  revalidatePath("/crews", "layout");
  return to("/crews/lineup");
}
