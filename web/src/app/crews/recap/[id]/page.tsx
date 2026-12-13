import { notFound } from "next/navigation";
import { isMember, loadWorld, requireStep } from "@/lib/crews";
import { jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Screen, fmtDay, fmtTime, userAvatar } from "../../ui";
import ShareButton from "./ShareButton";

// (Typed by hand: PageProps for a new route only exists after next generates the route types.)
// The crew's festival-ticket stub to screenshot or share. No names: only mascots, numbers and artists.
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
      {/* A festival ticket stub: photo on top, tear line, ticket fields on paper, squad + barcode at the bottom. */}
      <div className="animate-rise mx-auto w-full max-w-[340px] -rotate-1 drop-shadow-[0_20px_40px_#ff93d930]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-t-[20px] bg-[radial-gradient(circle_at_30%_10%,#f2a7d8_0%,#5b2a4f_55%,#000_100%)]">
          {set.artists.image_url && <img src={set.artists.image_url} alt="" className="absolute inset-0 size-full object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/40" />
          <span className="absolute inset-x-4 top-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-[.12em]">
            <span className="flex items-center gap-1.5"><img src="/app/assets/logo.png" alt="" className="size-5" />NIBIRU Squad</span>
            <span className="rounded-full bg-pink px-2 py-0.5 text-black">Admit {members.length}</span>
          </span>
          <b className="absolute inset-x-4 bottom-3 text-[32px] leading-none">{set.artists.name}</b>
        </div>
        {/* Tear line: dashed rule with two half-circle notches cut out of the sides (black = page background). */}
        <div className="relative h-5 bg-[#fff2fb]">
          <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-black/20" />
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-black" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-black" />
        </div>
        <div className="rounded-b-[20px] bg-[#fff2fb] px-5 pt-4 pb-5 text-black">
          <dl className="grid grid-cols-3 gap-x-3 gap-y-3 [&_dt]:text-[10px] [&_dt]:font-bold [&_dt]:uppercase [&_dt]:tracking-[.1em] [&_dt]:text-black/45 [&_dd]:font-bold [&_dd]:leading-tight">
            <div className="col-span-2"><dt>Data</dt><dd>{fmtDay(set.day)}</dd></div>
            <div><dt>Scena</dt><dd>{set.stage}</dd></div>
            <div className="col-span-2"><dt>Ne-am văzut</dt><dd>{place}</dd></div>
            <div><dt>Ora</dt><dd className="tabular-nums">{fmtTime(crew!.meet_time)}</dd></div>
            <div><dt>Squad</dt><dd className="text-2xl">{members.length}</dd></div>
            <div className="col-span-2"><dt>Gust comun</dt><dd className="text-2xl text-pink-deep">{pct}%</dd></div>
          </dl>
          {shared.length > 0 && <p className="mt-3 text-[12px] leading-snug text-black/60">Ascultăm toți: <b className="text-black">{shared.join(" · ")}</b></p>}
          <div className="mt-4 flex items-center gap-3 border-t border-black/10 pt-4">
            <span className="flex shrink-0">
              {members.map(uid => <Avatar key={uid} name="" image={userAvatar(uid)} size="size-8" className="-ml-2 first:ml-0 ring-2 ring-[#fff2fb]" />)}
            </span>
            {/* Barcode drawn from the crew id, so every squad's ticket looks different. */}
            <span aria-hidden className="flex h-8 min-w-0 flex-1 items-stretch justify-end gap-[2px] overflow-hidden">
              {[...id.replace(/-/g, "")].slice(0, 28).map((c, i) => <span key={i} className="bg-black" style={{ width: (parseInt(c, 16) % 3) + 1 }} />)}
            </span>
          </div>
          <p className="mt-1.5 text-right font-mono text-[10px] tracking-[.2em] text-black/45">SQUAD #{id.slice(0, 6).toUpperCase()}</p>
        </div>
      </div>
    </Screen>
  );
}
