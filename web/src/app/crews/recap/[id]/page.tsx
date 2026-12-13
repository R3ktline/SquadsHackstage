import { notFound } from "next/navigation";
import { isMember, loadWorld, requireStep } from "@/lib/crews";
import { jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, Screen, fmtDay, fmtTime, userAvatar } from "../../ui";
import ShareButton from "./ShareButton";

// (Typed by hand: PageProps for a new route only exists after next generates the route types.)
// The crew's "Wrapped": a story-sized card to screenshot or share. No names: only mascots, numbers and artists.
export default async function RecapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireStep("crew");
  if (!(await isMember(id, me.id))) notFound();
  const db = supabaseAdmin();
  const [w, { data: crew }, { data: artists }] = await Promise.all([
    loadWorld(),
    db.from("crews").select("set_id, meet_time, sets(day, stage, artists(name, image_url)), meet_points(label)").eq("id", id).single(),
    db.from("artists").select("id, name"),
  ]);
  const set = crew!.sets as unknown as { day: string; stage: string; artists: { name: string; image_url: string | null } };
  const place = (crew!.meet_points as unknown as { label: string }).label.split(", ")[0];
  const name = new Map((artists ?? []).map(a => [a.id, a.name]));
  const members = w.crewMembers(id);
  const meFan = w.fan(me.id, crew!.set_id);
  const others = members.filter(u => u !== me.id).map(u => w.fan(u, crew!.set_id));
  const pct = Math.round(100 * others.reduce((sum, f) => sum + jaccard(meFan.artists, f.artists), 0) / Math.max(1, others.length));
  // Artists two or more of you picked, most shared first.
  const count = new Map<string, number>();
  for (const f of [meFan, ...others]) for (const a of f.artists) count.set(a, (count.get(a) ?? 0) + 1);
  const shared = [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => name.get(a)).filter(Boolean) as string[];

  return (
    <Screen title="Recap-ul squad-ului" back={`/crews/set/${crew!.set_id}`}
      action={<ShareButton text={`Am fost în squad la ${set.artists.name} cu ${members.length - 1} fani pe care nu-i știam. ${pct}% gust comun. #NIBIRUSquad`} />}>
      <div className="relative isolate mx-auto flex aspect-[9/16] max-h-[70dvh] flex-col overflow-hidden rounded-[24px] bg-[radial-gradient(circle_at_30%_10%,#f2a7d8_0%,#5b2a4f_45%,#000_85%)] p-6">
        {set.artists.image_url && <>
          <img src={set.artists.image_url} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          {/* Photo fades into pink then black, so the stats below stay readable on any photo. */}
          <span className="absolute inset-0 -z-10 bg-gradient-to-b from-black/30 via-[#5b2a4f]/60 via-45% to-black to-75%" />
        </>}
        <span className="flex items-center gap-2 text-sm font-bold"><img src="/app/assets/logo.png" alt="" className="size-6" />NIBIRU Squad</span>
        <span className="mt-auto text-[13px] uppercase tracking-wider text-white/70">{fmtDay(set.day)} · {set.stage}</span>
        <b className="text-[34px] leading-tight">{set.artists.name}</b>
        <span className="mt-4 flex">
          {members.map(uid => <Avatar key={uid} name="" image={userAvatar(uid)} size="size-12" className="-ml-3 first:ml-0 ring-2 ring-black" />)}
        </span>
        <dl className="mt-5 grid grid-cols-2 gap-4">
          <div><dt className="text-[12px] text-white/70">În squad</dt><dd className="text-[28px] font-bold">{members.length} fani</dd></div>
          <div><dt className="text-[12px] text-white/70">Gust comun</dt><dd className="text-[28px] font-bold">{pct}%</dd></div>
        </dl>
        <span className="mt-4 flex items-center gap-2 text-[14px]"><Icon name="pin" className="size-4" />Ne-am văzut la {place}, {fmtTime(crew!.meet_time)}</span>
        {shared.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{shared.map(a => <span key={a} className="chip">{a}</span>)}</div>}
      </div>
    </Screen>
  );
}
