import Link from "next/link";
import { notFound } from "next/navigation";
import { eventOfSet, eventsOf, getMe, getSets } from "@/lib/crews";
import { Screen } from "../shell";
import { ActionBar, Avatar, Icon, fmtDay, fmtTime } from "../ui";
import BuyForm from "./BuyForm";

// Squads' ticket page for one event (?e=Club Night): who plays, when and where, and the (demo) purchase.
// Open to anyone: buying is how someone without an account gets one.
export default async function TicketPage({ searchParams }: PageProps<"/crews/bilet">) {
  const { e } = await searchParams;
  const event = typeof e === "string" ? e : "";
  const [sets, me] = await Promise.all([getSets(), getMe()]);
  const lineup = sets.filter(s => eventOfSet(s) === event).sort((a, b) => (a.day + a.start_time).localeCompare(b.day + b.start_time));
  if (!lineup.length) notFound();
  const signedIn = Boolean(me?.verified);
  const have = signedIn && (await eventsOf([me!.id])).get(me!.id)!.has(event);
  const artist = (s: (typeof lineup)[number]) => s.artists as unknown as { name: string; image_url: string | null };
  const photos = lineup.map(artist).filter(a => a.image_url).slice(0, 3);
  const days = [...new Set(lineup.map(s => s.day))];

  return (
    <Screen title={event} back="/crews/calendar">
      <div className="relative overflow-hidden rounded-3xl bg-card">
        <div className="grid h-44" style={{ gridTemplateColumns: `repeat(${photos.length}, minmax(0, 1fr))` }}>
          {photos.map(a => <img key={a.name} src={a.image_url!} alt="" className="size-full min-w-0 object-cover" />)}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <b className="block text-2xl leading-tight">{event}</b>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#ddd]">
            <span className="flex items-center gap-1"><Icon name="cal" className="size-3.5" />{days.map(fmtDay).join(" · ")}</span>
            <span className="flex items-center gap-1"><Icon name="pin" className="size-3.5" />{[...new Set(lineup.map(s => s.stage))].join(", ")}</span>
          </span>
        </div>
      </div>

      <h2 className="section-title">Cine cântă</h2>
      <ul className="space-y-2">
        {lineup.map(s => (
          <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-card p-3">
            <Avatar name={artist(s).name} image={artist(s).image_url} size="size-11" />
            <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{artist(s).name}</b><span className="meta">{fmtDay(s.day)} · {fmtTime(s.start_time)}</span></span>
          </li>
        ))}
      </ul>

      {have ? (
        <ActionBar>
          <p className="flex items-center justify-center gap-2 text-[14px] font-bold text-ok"><Icon name="check" className="size-4" />Ai bilet</p>
          <Link href="/crews/calendar" className="btn"><Icon name="users" className="size-4" />Cere squad din calendar</Link>
        </ActionBar>
      ) : <div className="mt-6"><BuyForm event={event} signedIn={signedIn} /></div>}
    </Screen>
  );
}
