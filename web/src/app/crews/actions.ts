"use server";
// Every write a fan can make. Inputs are validated here; trust decisions (ticket, age, conduct, crews) never
// come from the browser.
import { redirect, RedirectType } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";
import { assignmentRound, eventOfSet, eventsOf, getSets, holdsTicket, isPast, claimTicketFor, ensureGuest, getLineupIds, getMe, isMember, loadWorld, requireStep, runAssignment } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { stays, validCrew } from "@/lib/matching";

export type FormState = { error?: string; values?: Record<string, string> } | undefined;

// Login after the rules screen: the form carries the fan's "I accept the rules".
export async function claimTicket(_: FormState, form: FormData): Promise<FormState> {
  const firstName = String(form.get("first_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (form.get("agree") !== "on") redirect("/crews");
  // Sent back with every error, so the form keeps what the fan typed.
  const fail = (error: string) => ({ error, values: { first_name: firstName, email, code } });
  if (firstName.length < 1 || firstName.length > 40) return fail("Scrie-ți prenumele (maximum 40 de caractere).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return fail("Adresa de email nu pare corectă.");
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail("Nu am găsit acest bilet. Verifică codul și încearcă din nou.");
  const error = await claimTicketFor(code, firstName, email, { agreed_conduct: true });
  if (error) return fail(error);
  redirect("/crews/profile");
}

// Squads' ticket page: a ticket for one event. Someone without an account gets one with the ticket (name, email; the
// age comes from the ticket) and goes on to the rules and "Despre tine"; a signed-in fan goes back to the calendar.
// shortcut: demo purchase, no payment; it hands out the next free SQD-10xx code (from the top, like the NIBIRU login
// does with NIB-10xx). With a real ticket vendor the code comes with the purchase.
export async function buyTicket(_: FormState, form: FormData): Promise<FormState> {
  const event = String(form.get("event") ?? "");
  const [brand, sets, me] = await Promise.all([getBrand(), getSets(), getMe()]);
  if (brand.hosted) redirect("/crews"); // NIBIRU sells its tickets in its own app
  if (!sets.some(s => eventOfSet(s) === event)) return { error: "Evenimentul nu mai există. Reîncarcă pagina." };
  const db = supabaseAdmin();
  let userId = me?.verified ? me.id : null;
  if (!userId) {
    const firstName = String(form.get("first_name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const fail = (error: string) => ({ error, values: { first_name: firstName, email } });
    if (firstName.length < 1 || firstName.length > 40) return fail("Scrie-ți prenumele (maximum 40 de caractere).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return fail("Adresa de email nu pare corectă.");
    const { data: free } = await db.from("tickets").select("code").like("code", "SQD-10%").is("used_by", null).order("code", { ascending: false }).limit(1).maybeSingle();
    if (!free) return fail("Nu mai sunt bilete demo. Resetează demo-ul din /admin.");
    const error = await claimTicketFor(free.code, firstName, email, {});
    if (error) return fail(error);
    // The fan is whoever now holds the code (getAuthUserId is cached from before the sign-in).
    userId = (await db.from("tickets").select("used_by").eq("code", free.code).single()).data?.used_by ?? null;
    if (!userId) return fail("Nu am putut emite biletul. Încearcă din nou.");
  }
  await db.from("event_tickets").upsert({ user_id: userId, event }, { ignoreDuplicates: true });
  revalidatePath("/crews", "layout");
  redirect(me?.verified ? "/crews/calendar" : "/crews/profile");
}

// "Urmărește" in the calendar's discovery: the artist joins your picks (and your calendar).
export async function followArtist(artistId: string) {
  const me = await getMe();
  if (!me?.verified) redirect("/crews");
  const db = supabaseAdmin();
  if (!(await db.from("artists").select("id").eq("id", artistId).maybeSingle()).data) return;
  await db.from("user_artists").upsert({ user_id: me.id, artist_id: artistId, source: "picked" }, { ignoreDuplicates: true });
  revalidatePath("/crews", "layout");
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireStep("profile");
  const gender = String(form.get("gender"));
  const party = String(form.get("party_style"));
  const fanLevel = Number(form.get("fan_level"));
  const womenOnly = form.get("women_only") === "on";
  if (!["f", "m", "x"].includes(gender)) return { error: "Alege o opțiune la gen." };
  if (!["chill", "activ"].includes(party)) return { error: "Alege ce fel de petrecăreț ești." };
  if (!Number.isInteger(fanLevel) || fanLevel < 1 || fanLevel > 5) return { error: "Alege cât de mare fan ești (1–5)." };
  if (womenOnly && gender !== "f") return { error: "Squad-urile doar cu femei sunt disponibile doar pentru femei." };
  if (!me.agreed_conduct && form.get("agree") !== "on") return { error: "Bifează că accepți regulile squad-urilor." };
  await supabaseAdmin().from("users").update({ gender, party_style: party, fan_level: fanLevel, women_only: womenOnly, agreed_conduct: true }).eq("id", me.id);
  // Editing from the profile page stays there (it shows the new answers); onboarding goes on to the next step.
  if (me.onboarded && me.lineupPicks >= 3) { revalidatePath("/crews", "layout"); redirect("/crews/profile"); }
  redirect(me.lineupPicks >= 3 ? "/crews/lineup" : "/crews/artists");
}

export async function saveArtists(_: FormState, form: FormData): Promise<FormState> {
  // No ticket needed: without one the picks go on a local account (ensureGuest) that the ticket later verifies.
  const me = (await getMe())?.verified ? await requireStep("artists") : await getMe();
  const ids = [...new Set(form.getAll("artist").map(String))];
  const db = supabaseAdmin();
  const [{ data: known }, lineup] = await Promise.all([db.from("artists").select("id").in("id", ids), getLineupIds()]);
  if ((known?.length ?? 0) !== ids.length) return { error: "Unul dintre artiști nu mai există. Reîncarcă pagina." };
  if (ids.filter(id => lineup.has(id)).length < 3) return { error: "Alege cel puțin 3 artiști din lineup-ul de anul acesta." };
  const userId = await ensureGuest();
  if (!userId) return { error: "Nu am putut porni sesiunea. Încearcă din nou." };
  const fromSpotify = new Set(me?.picks.filter(p => p.source === "spotify").map(p => p.artist_id));
  await db.from("user_artists").delete().eq("user_id", userId);
  await db.from("user_artists").insert(ids.map(artist_id => ({ user_id: userId, artist_id, source: fromSpotify.has(artist_id) ? "spotify" : "picked" })));
  revalidatePath("/crews", "layout");
  if (!me?.verified) redirect("/crews/calendar");
  // Opened from the profile: back there with the new artists; otherwise (onboarding, the lineup's link) on to the lineup.
  if (me.onboarded && form.get("din") === "profil") redirect("/crews/profile");
  redirect("/crews/lineup");
}

// "Vreau squad" for a set: the fan joins the waiting list; the waiting screen then runs assignment rounds.
export async function requestCrew(setId: string) {
  const me = await requireStep("crew");
  if (!me.adult) return;
  const db = supabaseAdmin();
  const [{ data: set }, events, { hosted }] = await Promise.all([db.from("sets").select("event, artists(event)").eq("id", setId).maybeSingle(), eventsOf([me.id]), getBrand()]);
  if (!set || !holdsTicket(hosted, me.email, eventOfSet(set), events.get(me.id)!)) redirect("/crews/lineup");
  await db.from("set_attendance").upsert({ user_id: me.id, set_id: setId }, { onConflict: "user_id,set_id", ignoreDuplicates: true });
  revalidatePath("/crews", "layout");
  // replace: the set screen takes the lineup's place in history, so the phone's back from a found squad doesn't land on the lineup.
  redirect(`/crews/set/${setId}`, RedirectType.replace);
}

// Called every few seconds by the waiting screen.
export async function checkCrew(setId: string) {
  const me = await requireStep("crew");
  if (me.adult) await assignmentRound(setId, me.id);
}

// "Doar fete" for one set while waiting; the next round matches with it. Only for women, like the profile option.
export async function setWomenOnlyAt(setId: string, on: boolean) {
  const me = await requireStep("crew");
  if (me.gender !== "f") return;
  await supabaseAdmin().from("set_attendance").update({ women_only: on }).eq("user_id", me.id).eq("set_id", setId);
  revalidatePath(`/crews/set/${setId}`);
}

// Stop waiting for a crew at this set.
export async function cancelRequest(setId: string) {
  const me = await requireStep("crew");
  await supabaseAdmin().from("set_attendance").delete().eq("user_id", me.id).eq("set_id", setId);
  revalidatePath("/crews", "layout");
  redirect("/crews/lineup");
}

// Leaving a crew also leaves the waiting list for that set. The crew stays if 2+ remain; if that would leave one
// woman alone in a mixed crew, she goes back to waiting and is placed again.
export async function leaveCrew(crewId: string) {
  const me = await requireStep("crew");
  if (!(await isMember(crewId, me.id))) redirect("/crews/lineup");
  const db = supabaseAdmin();
  const { data: crew } = await db.from("crews").select("set_id").eq("id", crewId).single();
  await db.from("crew_members").delete().eq("crew_id", crewId).eq("user_id", me.id);
  await db.from("crew_leaves").upsert({ user_id: me.id, crew_id: crewId }, { ignoreDuplicates: true }); // asking again: this crew comes last
  await db.from("set_attendance").delete().eq("user_id", me.id).eq("set_id", crew!.set_id);

  const w = await loadWorld();
  const rest = w.crewMembers(crewId).map(id => w.fan(id, crew!.set_id));
  if (rest.length < 2) await db.from("crews").delete().eq("id", crewId);
  else if (!validCrew(rest, 2)) {
    const lone = rest.find(f => f.gender === "f")!;
    await db.from("crew_members").delete().eq("crew_id", crewId).eq("user_id", lone.id);
    if (rest.length - 1 < 2) await db.from("crews").delete().eq("id", crewId);
  }
  await runAssignment(crew!.set_id);
  revalidatePath("/crews", "layout");
  redirect("/crews/lineup");
}

// "Aș mai merge cu ei" after the festival. The vote is never shown to anyone; only whether the crew stays.
export async function voteAgain(crewId: string, again: boolean) {
  const me = await requireStep("crew");
  if (!(await isMember(crewId, me.id))) return;
  const db = supabaseAdmin();
  const { data: crew } = await db.from("crews").select("sets(day, end_time)").eq("id", crewId).single();
  if (!isPast(crew!.sets as unknown as { day: string; end_time: string })) return;
  await db.from("crew_votes").upsert({ crew_id: crewId, user_id: me.id, again });
  const [{ data: members }, { data: votes }] = await Promise.all([
    db.from("crew_members").select("user_id, users(is_seed)").eq("crew_id", crewId),
    db.from("crew_votes").select("user_id, again").eq("crew_id", crewId),
  ]);
  const yes = new Set((votes ?? []).filter(v => v.again).map(v => v.user_id));
  // shortcut: seed fans follow the real fans' "da" since nobody votes for them (a lone "nu" never keeps the crew);
  // drop this once crews are all real fans.
  const yesCount = !yes.size ? 0 : (members ?? []).filter(m => yes.has(m.user_id) || (m.users as unknown as { is_seed: boolean }).is_seed).length;
  await db.from("crews").update({ permanent: stays(members?.length ?? 0, yesCount) }).eq("id", crewId);
  revalidatePath("/crews", "layout");
}

const REASONS = ["Hărțuire sau amenințări", "Comportament nepotrivit", "Spam sau înșelătorie", "Altceva"];

export async function report(crewId: string, messageId: string | null, reason: string): Promise<{ ok: boolean }> {
  const me = await getMe();
  if (!me || !REASONS.includes(reason) || !(await isMember(crewId, me.id))) return { ok: false };
  const db = supabaseAdmin();
  if (messageId) {
    const { data: msg } = await db.from("messages").select("crew_id").eq("id", messageId).maybeSingle();
    if (msg?.crew_id !== crewId) return { ok: false };
  }
  const { error } = await db.from("reports").insert({ crew_id: crewId, message_id: messageId, reporter_id: me.id, reason });
  return { ok: !error };
}
