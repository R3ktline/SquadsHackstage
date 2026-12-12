import Link from "next/link";
import { loadWorld, requireStep } from "@/lib/crews";
import { MIN_SCORE, score, setMatch } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { requestCrew } from "../actions";
import { Avatar, Header, Icon, fmtDay, fmtTime, step } from "../ui";

export default async function LineupPage() {
  const me = await requireStep("lineup");
  const [w, { data: sets }] = await Promise.all([
    loadWorld(),
    supabaseAdmin().from("sets").select("id, stage, day, start_time, artist_id, artists(name, image_url)"),
  ]);
  const meFan = w.fan(me.id);
  const rows = (sets ?? []).map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, s.id));
    const status = w.members.some(m => m.set_id === s.id && m.user_id === me.id) ? "crew"
      : w.attendance.some(a => a.set_id === s.id && a.user_id === me.id) ? "waiting" : "none";
    return { ...s, artist: s.artists as unknown as { name: string; image_url: string | null }, status,
      match: setMatch(meFan, s.artist_id, others), similar: others.filter(o => score(meFan, o) >= MIN_SCORE).length };
  }).sort((a, b) => b.match - a.match || a.day.localeCompare(b.day));

  return (
    <>
      <Header title="Lineup-ul tău" back={me.adult ? "/crews/artists" : "/crews"} step={step(5, "Alege la ce artiști vrei un crew")} />
      {!me.adult && <p className="msg-bad mb-4">Ai sub 18 ani: poți vedea lineup-ul, dar nu poți intra într-un crew.</p>}
      <ul className="space-y-2.5">
        {rows.map(s => (
          <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-card p-3">
            <Avatar name={s.artist.name} image={s.artist.image_url} />
            <div className="min-w-0 flex-1">
              <b className="block truncate text-[13px]">{s.artist.name}</b>
              <small className="block text-[11px] capitalize text-[#aaa]">{fmtDay(s.day)} · {fmtTime(s.start_time)}</small>
              <small className="block text-[11px] text-[#aaa]">{s.stage}</small>
              {me.adult && <small className="block text-[11px] text-[#aaa]"><b className="text-pink">{s.match}% potrivire</b> · {s.similar} cu gust similar vor crew</small>}
            </div>
            {!me.adult ? (
              <span className="rounded-full bg-line px-4 py-3 text-xs font-bold text-muted">18+</span>
            ) : s.status === "crew" ? (
              <Link href={`/crews/set/${s.id}`} className="flex min-h-11 items-center gap-1 rounded-full bg-ok-bg px-3 text-xs font-bold text-ok"><Icon name="users" className="size-4" />Crew</Link>
            ) : s.status === "waiting" ? (
              <Link href={`/crews/set/${s.id}`} className="flex min-h-11 items-center gap-1 rounded-full border border-pink px-3 text-xs font-bold text-pink"><Icon name="clock" className="size-4" />Aștepți</Link>
            ) : (
              <form action={requestCrew.bind(null, s.id)}>
                <button className="min-h-11 rounded-full bg-pink px-4 text-xs font-bold text-black">Vreau crew</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
