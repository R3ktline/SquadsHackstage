"use server";
// Every write a fan can make. Inputs are validated here; trust decisions (ticket, age, conduct, crews) never
// come from the browser.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { assignmentRound, getAuthUserId, getMe, isMember, loadWorld, requireStep, runAssignment } from "@/lib/crews";
import { validCrew } from "@/lib/matching";

export type FormState = { error?: string } | undefined;

export async function claimTicket(_: FormState, form: FormData): Promise<FormState> {
  const firstName = String(form.get("first_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (firstName.length < 1 || firstName.length > 40) return { error: "Scrie-ți prenumele (maximum 40 de caractere)." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { error: "Adresa de email nu pare corectă." };
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return { error: "Nu am găsit acest bilet. Verifică codul și încearcă din nou." };

  const db = supabaseAdmin();
  const { data: ticket } = await db.from("tickets").select("code, birth_date, used_by").eq("code", code).maybeSingle();
  if (!ticket) return { error: "Nu am găsit acest bilet. Verifică codul și încearcă din nou." };

  let userId = await getAuthUserId();
  if (!userId) {
    const { data, error } = await (await supabaseServer()).auth.signInAnonymously();
    if (error || !data.user) return { error: "Nu am putut porni sesiunea. Încearcă din nou." };
    userId = data.user.id;
  }
  if (ticket.used_by && ticket.used_by !== userId) return { error: "Acest bilet este deja folosit pe alt telefon." };

  // The birth date comes from the ticket record, never from the fan.
  const { error } = await db.from("users").upsert({ id: userId, first_name: firstName, email, birth_date: ticket.birth_date, verified: true });
  if (error) return { error: "Nu am putut salva profilul. Încearcă din nou." };
  const claim = await db.from("tickets").update({ used_by: userId }).eq("code", code).or(`used_by.is.null,used_by.eq.${userId}`).select("code");
  if (!claim.data?.length) return { error: "Acest bilet este deja folosit pe alt telefon." };
  redirect("/crews");
}

export async function agreeConduct() {
  const me = await requireStep("conduct");
  await supabaseAdmin().from("users").update({ agreed_conduct: true }).eq("id", me.id);
  redirect("/crews/profile");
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
  if (womenOnly && gender !== "f") return { error: "Crew-urile doar cu femei sunt disponibile doar pentru femei." };
  await supabaseAdmin().from("users").update({ gender, party_style: party, fan_level: fanLevel, women_only: womenOnly }).eq("id", me.id);
  redirect(me.picks.length >= 3 ? "/crews/lineup" : "/crews/artists");
}

export async function saveArtists(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireStep("artists");
  const ids = [...new Set(form.getAll("artist").map(String))];
  if (ids.length < 3) return { error: "Alege cel puțin 3 artiști." };
  const db = supabaseAdmin();
  const { data: known } = await db.from("artists").select("id").in("id", ids);
  if ((known?.length ?? 0) !== ids.length) return { error: "Unul dintre artiști nu mai există. Reîncarcă pagina." };
  const fromSpotify = new Set(me.picks.filter(p => p.source === "spotify").map(p => p.artist_id));
  await db.from("user_artists").delete().eq("user_id", me.id);
  await db.from("user_artists").insert(ids.map(artist_id => ({ user_id: me.id, artist_id, source: fromSpotify.has(artist_id) ? "spotify" : "picked" })));
  redirect("/crews/lineup");
}

// "Vreau crew" for a set: the fan joins the waiting list; the waiting screen then runs assignment rounds.
export async function requestCrew(setId: string) {
  const me = await requireStep("crew");
  if (!me.adult) return;
  const db = supabaseAdmin();
  await db.from("set_attendance").upsert({ user_id: me.id, set_id: setId }, { onConflict: "user_id,set_id", ignoreDuplicates: true });
  revalidatePath("/crews", "layout");
  redirect(`/crews/set/${setId}`);
}

// Called every few seconds by the waiting screen.
export async function checkCrew(setId: string) {
  const me = await requireStep("crew");
  if (me.adult) await assignmentRound(setId, me.id);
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
