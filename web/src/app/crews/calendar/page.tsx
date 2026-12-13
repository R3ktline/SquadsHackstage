import Link from "next/link";
import { getMe, now } from "@/lib/crews";
import { Screen } from "../shell";
import { Icon, fmtDay } from "../ui";
import SetRow from "../SetRow";
import SubmitButton from "../SubmitButton";
import WaitForCrew from "../set/[id]/WaitForCrew";
import { followArtist } from "../actions";
import { lineupRows } from "../lineup/rows";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

// Open to anyone, no setup first. Signed in: the concerts of the artists you follow, plus "Descoperă" (artists you
// don't follow yet, fans like you first) with "Urmărește" and the ticket. Just looking: every concert, to discover.
// One day at a time: tapping a date (?zi=) swaps only the panel under the grid; sets that already played sit at the
// very bottom, whatever the date.
export default async function CalendarPage({ searchParams }: PageProps<"/crews/calendar">) {
  const [account, { zi }] = await Promise.all([getMe(), searchParams]);
  const me = account?.verified ? account : null;
  const { rows, events, headliners } = await lineupRows(me);
  // Without a ticket, the artists picked on the local account still count as followed.
  const followed = new Set(account?.picks.map(p => p.artist_id));
  const mine = (r: (typeof rows)[number]) => followed.has(r.artist_id);
  const all = rows.sort((a, b) => (a.day + a.start_time).localeCompare(b.day + b.start_time));
  const upcoming = all.filter(r => !r.past), played = all.filter(r => r.past).reverse();
  const byDay = Map.groupBy(upcoming, r => r.day);
  // The chosen day, else the first one with a concert still ahead (one of yours first).
  const selected = typeof zi === "string" && byDay.has(zi) ? zi : (upcoming.find(mine) ?? upcoming[0])?.day;
  const daySets = byDay.get(selected ?? "") ?? [];
  const dayMine = daySets.filter(mine), dayOthers = daySets.filter(s => !mine(s));
  const today = now().slice(0, 10);
  const months = [...new Set(all.map(r => r.day.slice(0, 7)))];
  // Discovery: upcoming, not followed; fans like you waiting first, then your match, then the soonest.
  const discover = all.filter(r => !mine(r) && !r.past).sort((a, b) => b.similar - a.similar || b.match - a.match).slice(0, 8);
  const row = (s: (typeof all)[number]) => <SetRow key={s.id} s={s} adult={me?.adult ?? true} tickets={events} headliners={headliners} />;

  return (
    <Screen title="Calendar" back="/crews">
      {me && <WaitForCrew setIds={all.filter(r => r.status === "waiting").map(r => r.id)} />}

      {months.map(month => {
        const [y, m] = month.split("-").map(Number);
        const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
        const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" });
        return (
          <section key={month} className="mb-2 rounded-3xl bg-card p-4" aria-label={title}>
            <h2 className="mb-3 text-[17px] font-bold capitalize">{title}</h2>
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((d, i) => <span key={i} className="pb-1 text-[11px] font-semibold text-muted">{d}</span>)}
              {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: days }, (_, i) => {
                const date = `${month}-${String(i + 1).padStart(2, "0")}`, sets = byDay.get(date);
                const cls = `relative grid aspect-square place-items-center rounded-xl text-[14px] ${date === today ? "ring-1 ring-white" : ""}`;
                if (!sets) return <span key={date} className={`${cls} text-[#555]`}>{i + 1}</span>;
                // Selected: filled. Solid tint: one of your artists plays. Outlined: only artists to discover.
                const on = date === selected, yours = sets.some(mine);
                return (
                  <Link key={date} href={`?zi=${date}`} replace scroll={false} aria-current={on ? "date" : undefined}
                    aria-label={`${fmtDay(date)}: ${sets.map(s => s.artist.name).join(", ")}`}
                    className={`${cls} font-bold transition active:scale-95 ${on ? "bg-pink text-black" : yours ? "bg-pink/15 text-pink hover:bg-pink/25" : "border border-pink/30 hover:border-pink"}`}>
                    {i + 1}
                    <span className="absolute bottom-1 flex gap-0.5">{sets.slice(0, 3).map(s => <i key={s.id} className={`size-1 rounded-full ${on ? "bg-black" : mine(s) ? "bg-pink" : "bg-white/40"}`} />)}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* The chosen day: the only part that changes when you tap a date. */}
      {selected && (
        <section key={selected} className="animate-rise">
          <h2 className="section-title">{fmtDay(selected)}</h2>
          <ul className="space-y-2.5">{dayMine.map(row)}</ul>
          {me && dayMine.length > 0 && dayOthers.length > 0 && <p className="mt-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Descoperă</p>}
          <ul className="space-y-2.5">{dayOthers.map(row)}</ul>
        </section>
      )}

      {discover.length > 0 && <>
        <h2 className="section-title flex items-baseline justify-between">Descoperă
          {me && <Link href="/crews/artists" className="text-[13px] font-medium text-pink hover:underline">Artiștii tăi</Link>}
        </h2>
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {discover.map(s => (
            <li key={s.id} className="relative w-40 shrink-0 snap-start overflow-hidden rounded-3xl bg-card">
              {s.artist.image_url ? <img src={s.artist.image_url} alt="" className="h-40 w-full object-cover" /> : <span className="block h-40 bg-raised" />}
              <span className="absolute inset-x-0 top-0 h-40 bg-gradient-to-t from-card to-transparent" />
              {s.similar > 0 && <span className="absolute top-2.5 left-2.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-pink">{s.similar} ca tine</span>}
              <div className="relative -mt-10 flex flex-col gap-2 p-3 pt-0">
                <span><b className="block truncate text-[15px]">{s.artist.name}</b>
                  <span className="block truncate text-[12px] text-muted">{s.event ?? s.artist.genre} · {fmtDay(s.day).split(",")[0]}</span></span>
                {me && <form action={followArtist.bind(null, s.artist_id)}>
                  <SubmitButton pendingLabel="" className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-pink text-[12px] font-bold text-black transition active:scale-95">
                    <Icon name="plus" className="size-3.5" />Urmărește
                  </SubmitButton>
                </form>}
                {!s.ticket && s.buy && <a href={s.buy} className="flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-pink/60 text-[12px] font-bold text-pink transition hover:border-pink">
                  <Icon name="ticket" className="size-3.5" />Bilet
                </a>}
              </div>
            </li>
          ))}
        </ul>
      </>}

      {/* Last, whatever the date: who already played, most recent first. */}
      {played.length > 0 && <>
        <h2 className="section-title">Au cântat deja</h2>
        <ul className="space-y-2.5 opacity-60">{played.map(row)}</ul>
      </>}
    </Screen>
  );
}
