import Link from "next/link";
import { requireStep } from "@/lib/crews";
import { Screen } from "../shell";
import { lineupRows } from "./rows";
import SetRow from "../SetRow";
import WaitForCrew from "../set/[id]/WaitForCrew";
import SetSearch from "./SetSearch";

export default async function LineupPage() {
  const me = await requireStep("lineup");
  const { rows: lineup, events, headliners, hosted } = await lineupRows(me);
  // Sets that already ended go last, under "Au cântat deja": their squads live under Trecute on the hub.
  const all = lineup.sort((a, b) => b.match - a.match || a.day.localeCompare(b.day));
  const rows = all.filter(r => !r.past), ended = all.filter(r => r.past);
  // Squads sells tickets per event, so a recommendation may come with "Ia bilet" instead of "Vreau squad".
  const top = rows.filter(r => r.match > 0 && r.status === "none" && (r.ticket || !hosted)).slice(0, 3);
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
