import Link from "next/link";
import { eventsOf, isPast, loadWorld, requireStep } from "@/lib/crews";
import { hasTicketFor, ticketedArtists } from "@/lib/nibiru";
import { MIN_SCORE, score, setMatch } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../ui";
import SetRow from "../SetRow";
import WaitForCrew from "../set/[id]/WaitForCrew";
import SetSearch from "./SetSearch";

export default async function LineupPage() {
  const me = await requireStep("lineup");
  const [w, { data: sets }, events] = await Promise.all([
    loadWorld(),
    supabaseAdmin().from("sets").select("id, stage, day, start_time, end_time, artist_id, artists(name, image_url, event)"),
    eventsOf([me.id]).then(m => m.get(me.id)!),
  ]);
  const meFan = w.fan(me.id);
  const headliners = ticketedArtists(me.email);
  // Sets that already ended go last, under "Au cântat deja": their squads live under Trecute on the hub.
  const all = (sets ?? []).map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, s.id));
    const status = w.members.some(m => m.set_id === s.id && m.user_id === me.id) ? "crew"
      : w.attendance.some(a => a.set_id === s.id && a.user_id === me.id) ? "waiting" : "none";
    const artist = s.artists as unknown as { name: string; image_url: string | null; event: string | null };
    return { ...s, artist, status, ticket: hasTicketFor(me.email, artist.event, events),
      match: setMatch(meFan, s.artist_id, others), similar: others.filter(o => score(meFan, o) >= MIN_SCORE).length, past: isPast(s) };
  }).sort((a, b) => b.match - a.match || a.day.localeCompare(b.day));
  const rows = all.filter(r => !r.past), ended = all.filter(r => r.past);
  const top = rows.filter(r => r.match > 0 && r.status === "none" && r.ticket).slice(0, 3);
  const rest = rows.filter(r => !top.includes(r));

  const row = (s: (typeof all)[number], featured = false) =>
    <SetRow key={s.id} s={s} featured={featured} adult={me.adult} tickets={events} headliners={headliners} />;

  return (
    <Screen step={me.adult && !me.onboarded ? 5 : undefined} title="Alege seturile" back="/crews">
      <SetSearch />
      <WaitForCrew setIds={rows.filter(r => r.status === "waiting").map(r => r.id)} />
      {!me.adult && <p className="msg-bad mb-4">Ai sub 18 ani: poți vedea lineup-ul, dar nu poți intra într-un squad.</p>}
      {me.adult && top.length > 0 && (
        <>
          {/* The picks come from your artists: change them right where you see what they bring. */}
          <h2 data-hide-on-search className="section-title mt-0 flex items-baseline justify-between">Recomandate pentru tine
            {me.onboarded && <Link href="/crews/artists" className="text-[13px] font-medium text-pink hover:underline">Schimbă artiștii</Link>}
          </h2>
          <ul className="stagger space-y-2.5">{top.map(s => row(s, true))}</ul>
          <h2 data-hide-on-search className="section-title">Tot lineup-ul</h2>
        </>
      )}
      <ul className="stagger space-y-2.5">{rest.map(s => row(s))}</ul>
      {ended.length > 0 && (
        <>
          <h2 data-hide-on-search className="section-title">Au cântat deja</h2>
          <ul className="space-y-2.5 opacity-60">{ended.map(s => row(s))}</ul>
        </>
      )}
    </Screen>
  );
}
