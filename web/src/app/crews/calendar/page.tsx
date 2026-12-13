import Link from "next/link";
import { now, requireStep } from "@/lib/crews";
import { Screen } from "../shell";
import { Icon, fmtDay } from "../ui";
import SetRow from "../SetRow";
import WaitForCrew from "../set/[id]/WaitForCrew";
import { lineupRows } from "../lineup/rows";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

// Concerts and events of the artists you follow (your picks), as a month grid with a dot on each day that has one,
// then day by day with the same rows as the lineup (squad status, match, "Vreau squad").
export default async function CalendarPage() {
  const me = await requireStep("lineup");
  const { rows, events, headliners } = await lineupRows(me);
  const followed = new Set(me.picks.map(p => p.artist_id));
  const mine = rows.filter(r => followed.has(r.artist_id)).sort((a, b) => (a.day + a.start_time).localeCompare(b.day + b.start_time));
  const byDay = Map.groupBy(mine, r => r.day);
  const today = now().slice(0, 10);
  const months = [...new Set(mine.map(r => r.day.slice(0, 7)))];

  return (
    <Screen title="Calendar" back="/crews">
      <p className="-mt-2 mb-4 flex items-baseline justify-between gap-3 text-[13px] text-muted">
        Concertele artiștilor pe care îi urmărești.
        <Link href="/crews/artists" className="shrink-0 font-medium text-pink hover:underline">Schimbă artiștii</Link>
      </p>
      <WaitForCrew setIds={mine.filter(r => r.status === "waiting").map(r => r.id)} />

      {!mine.length && (
        <div className="card text-center">
          <Icon name="cal" className="mx-auto size-8 text-pink" />
          <p className="mt-2 font-bold">Niciun concert al artiștilor tăi deocamdată</p>
          <p className="mt-1 text-[13px] text-muted">Urmărește mai mulți artiști sau caută în tot lineup-ul.</p>
          <Link href="/crews/lineup" className="btn mt-4">Vezi tot lineup-ul</Link>
        </div>
      )}

      {months.map(month => {
        const [y, m] = month.split("-").map(Number);
        const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
        const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" });
        return (
          <section key={month} className="mb-6 rounded-3xl bg-card p-4" aria-label={title}>
            <h2 className="mb-3 text-[17px] font-bold capitalize">{title}</h2>
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((d, i) => <span key={i} className="pb-1 text-[11px] font-semibold text-muted">{d}</span>)}
              {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: days }, (_, i) => {
                const date = `${month}-${String(i + 1).padStart(2, "0")}`, sets = byDay.get(date);
                const cls = `relative grid aspect-square place-items-center rounded-xl text-[14px] ${date === today ? "ring-1 ring-white" : ""}`;
                return sets ? (
                  <a key={date} href={`#zi-${date}`} aria-label={`${fmtDay(date)}: ${sets.map(s => s.artist.name).join(", ")}`}
                    className={`${cls} bg-pink/15 font-bold text-pink transition hover:bg-pink/25 active:scale-95 ${date < today ? "opacity-50" : ""}`}>
                    {i + 1}
                    <span className="absolute bottom-1 flex gap-0.5">{sets.slice(0, 3).map(s => <i key={s.id} className="size-1 rounded-full bg-pink" />)}</span>
                  </a>
                ) : <span key={date} className={`${cls} text-[#555]`}>{i + 1}</span>;
              })}
            </div>
          </section>
        );
      })}

      {[...byDay].map(([day, sets]) => (
        <section key={day} id={`zi-${day}`} className={`scroll-mt-4 ${day < today ? "opacity-60" : ""}`}>
          <h2 className="section-title flex items-baseline justify-between">{fmtDay(day)}
            <span className="text-[12px] font-medium text-muted">{sets.length === 1 ? "1 concert" : `${sets.length} concerte`}</span>
          </h2>
          <ul className="stagger space-y-2.5">
            {sets.map(s => <SetRow key={s.id} s={s} adult={me.adult} tickets={events} headliners={headliners} />)}
          </ul>
        </section>
      ))}
    </Screen>
  );
}
