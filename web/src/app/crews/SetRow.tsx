import Link from "next/link";
import { requestCrew } from "./actions";
import { Avatar, Icon, StatusPill, fans, fmtDay, fmtTime, plain, ticketUrl } from "./ui";
import SubmitButton from "./SubmitButton";

export type SetRowData = {
  id: string; day: string; start_time: string; stage: string; event?: string | null; status: string; match: number; similar: number; ticket: boolean; past?: boolean;
  buy?: string | null; // where "Ia bilet" goes (buyUrl)
  artist: { name: string; image_url: string | null; event: string | null };
};

// One set in the lineup (and the hub's recommendations): artist, when and where, match, and the squad button.
export default function SetRow({ s, featured = false, adult, tickets, headliners }: {
  s: SetRowData; featured?: boolean; adult: boolean; tickets: Set<string>; headliners: Map<string, string>;
}) {
  const event = s.event ?? s.artist.event;
  return (
    <li data-search={plain(`${s.artist.name} ${s.stage} ${fmtDay(s.day)} ${event ?? ""}`)} className={`lift flex items-center gap-3 rounded-2xl p-3 ${featured ? "border-[1.5px] border-pink/50 bg-[#1d1219]" : "bg-card"}`}>
      <Avatar name={s.artist.name} image={s.artist.image_url} size={featured ? "size-14" : "size-12"} />
      <div className="min-w-0 flex-1">
        <b className="flex items-center gap-1.5 text-[14px]">
          <span className="truncate">{s.artist.name}</span>
          {event && tickets.has(event) && <span title={`Ai bilet la ${event}`} className="text-sky"><Icon name="ticket" className="size-3.5" /><span className="sr-only">Ai bilet la {event}</span></span>}
          {headliners.has(s.artist.name) && <span title="Headliner" className="text-[#ffd268]"><Icon name="star" className="size-4 fill-current" /><span className="sr-only">Headliner</span></span>}
        </b>
        <small className="meta block">{fmtDay(s.day)}, {fmtTime(s.start_time)}</small>
        {/* A set's own event (Squads: "Club Night") goes before the venue. */}
        <small className="meta block">{s.event ? `${s.event} · ${s.stage}` : s.stage}</small>
        {adult && s.status === "none" && s.ticket && !s.past && (
          <small className="mt-0.5 block text-xs text-muted"><b className="text-pink">{s.match}% potrivire</b>{s.similar > 0 && `, ${fans(s.similar, "fan similar așteaptă", "fani similari așteaptă")}`}</small>
        )}
      </div>
      {!adult ? (
        <span className="rounded-full bg-line px-4 py-3 text-xs font-bold text-muted">18+</span>
      ) : s.status !== "none" ? (
        <Link href={`/crews/set/${s.id}`} className="flex min-h-11 items-center"><StatusPill status={s.status as "crew" | "waiting"} /></Link>
      ) : s.past ? (
        <span className="rounded-full bg-line px-4 py-3 text-xs font-bold text-muted">A cântat</span>
      ) : !s.ticket ? (
        event
          ? <a href={s.buy ?? ticketUrl(event)} title={`Ia bilet la ${event}`} className="flex min-h-11 items-center gap-1.5 rounded-full border border-pink/60 px-4 text-xs font-bold text-pink transition hover:border-pink"><Icon name="ticket" className="size-3.5" />Ia bilet</a>
          : <span className="rounded-full bg-line px-4 py-3 text-xs font-bold text-muted">Fără bilet</span>
      ) : (
        <form action={requestCrew.bind(null, s.id)}>
          <SubmitButton pendingLabel="" className="flex min-h-11 items-center gap-2 rounded-full bg-pink px-4 text-xs font-bold text-black transition hover:scale-105 hover:shadow-[0_6px_18px_-6px_#ff93d9aa] active:scale-95 disabled:opacity-60">Vreau squad</SubmitButton>
        </form>
      )}
    </li>
  );
}
