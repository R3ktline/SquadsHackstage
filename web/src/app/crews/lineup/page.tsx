import Link from "next/link";
import { loadWorld, requireStep } from "@/lib/crews";
import { ticketedArtists, ticketedEvents } from "@/lib/nibiru";
import { MIN_SCORE, score, setMatch } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { requestCrew } from "../actions";
import { Avatar, Icon, Screen, StatusPill, fans, fmtDay, fmtTime } from "../ui";
import SubmitButton from "../SubmitButton";
import WaitForCrew from "../set/[id]/WaitForCrew";
import SetSearch from "./SetSearch";

export default async function LineupPage() {
  const me = await requireStep("lineup");
  const [w, { data: sets }] = await Promise.all([
    loadWorld(),
    supabaseAdmin().from("sets").select("id, stage, day, start_time, artist_id, artists(name, image_url, event)"),
  ]);
  const meFan = w.fan(me.id);
  const tickets = ticketedEvents(me.email), headliners = ticketedArtists(me.email);
  const rows = (sets ?? []).map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, s.id));
    const status = w.members.some(m => m.set_id === s.id && m.user_id === me.id) ? "crew"
      : w.attendance.some(a => a.set_id === s.id && a.user_id === me.id) ? "waiting" : "none";
    return { ...s, artist: s.artists as unknown as { name: string; image_url: string | null; event: string | null }, status,
      match: setMatch(meFan, s.artist_id, others), similar: others.filter(o => score(meFan, o) >= MIN_SCORE).length };
  }).sort((a, b) => b.match - a.match || a.day.localeCompare(b.day));
  const top = rows.filter(r => r.match > 0 && r.status === "none").slice(0, 3);
  const rest = rows.filter(r => !top.includes(r));

  const row = (s: (typeof rows)[number], featured = false) => (
    <li key={s.id} data-search={`${s.artist.name} ${s.stage}`.toLowerCase()} className={`lift flex items-center gap-3 rounded-2xl p-3 ${featured ? "border-[1.5px] border-pink/50 bg-[#1d1219]" : "bg-card"}`}>
      <Avatar name={s.artist.name} image={s.artist.image_url} size={featured ? "size-14" : "size-12"} />
      <div className="min-w-0 flex-1">
        <b className="flex items-center gap-1.5 text-[14px]">
          <span className="truncate">{s.artist.name}</span>
          {s.artist.event && tickets.has(s.artist.event) && <span title={`Ai bilet la ${s.artist.event}`} className="text-sky"><Icon name="ticket" className="size-3.5" /><span className="sr-only">Ai bilet la {s.artist.event}</span></span>}
          {headliners.has(s.artist.name) && <span title="Headliner" className="text-[#ffd268]"><Icon name="star" className="size-4 fill-current" /><span className="sr-only">Headliner</span></span>}
        </b>
        <small className="meta block">{fmtDay(s.day)}, {fmtTime(s.start_time)}</small>
        <small className="meta block">{s.stage}</small>
        {me.adult && s.status === "none" && (
          <small className="mt-0.5 block text-xs text-muted"><b className="text-pink">{s.match}% potrivire</b>{s.similar > 0 && `, ${fans(s.similar, "fan similar așteaptă", "fani similari așteaptă")}`}</small>
        )}
      </div>
      {!me.adult ? (
        <span className="rounded-full bg-line px-4 py-3 text-xs font-bold text-muted">18+</span>
      ) : s.status !== "none" ? (
        <Link href={`/crews/set/${s.id}`} className="flex min-h-11 items-center"><StatusPill status={s.status as "crew" | "waiting"} /></Link>
      ) : (
        <form action={requestCrew.bind(null, s.id)}>
          <SubmitButton pendingLabel="" className="flex min-h-11 items-center gap-2 rounded-full bg-pink px-4 text-xs font-bold text-black transition hover:scale-105 hover:shadow-[0_6px_18px_-6px_#ff93d9aa] active:scale-95 disabled:opacity-60">Vreau squad</SubmitButton>
        </form>
      )}
    </li>
  );

  return (
    <Screen step={me.adult && !me.onboarded ? 5 : undefined} title="Alege seturile" back="/crews">
      <SetSearch />
      <WaitForCrew setIds={rows.filter(r => r.status === "waiting").map(r => r.id)} />
      {!me.adult && <p className="msg-bad mb-4">Ai sub 18 ani: poți vedea lineup-ul, dar nu poți intra într-un squad.</p>}
      {me.adult && top.length > 0 && (
        <>
          <h2 data-hide-on-search className="section-title mt-0">Recomandate pentru tine</h2>
          <ul className="stagger space-y-2.5">{top.map(s => row(s, true))}</ul>
          <h2 data-hide-on-search className="section-title">Tot lineup-ul</h2>
        </>
      )}
      <ul className="stagger space-y-2.5">{rest.map(s => row(s))}</ul>
    </Screen>
  );
}
