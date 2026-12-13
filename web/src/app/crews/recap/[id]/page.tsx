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
    db.from("crews").select("set_id, meet_time, permanent, sets(day, stage, artist_id, artists(name, image_url)), meet_points(label)").eq("id", id).single(),
    db.from("artists").select("id, name"),
  ]);
  const set = crew!.sets as unknown as { day: string; stage: string; artist_id: string; artists: { name: string; image_url: string | null } };
  const place = (crew!.meet_points as unknown as { label: string }).label.split(", ")[0];
  const name = new Map((artists ?? []).map(a => [a.id, a.name]));
  const members = w.crewMembers(id);
  const fans = members.map(u => w.fan(u));

  // 1. Squad type, from party style (chill/activ) and fan level (1–5).
  const activ = fans.filter(f => f.party === "activ").length / fans.length;
  const devoted = fans.reduce((s, f) => s + f.fanLevel, 0) / fans.length >= 4;
  const [type, typeHint] = activ >= 2 / 3 ? (devoted ? ["Primul rând", "În față la scenă, știți toate versurile"] : ["Energie pură", "Ați sărit tot concertul"])
    : activ <= 1 / 3 ? (devoted ? ["Ascultători fini", "Relaxați, dar le știți toate piesele"] : ["Vibe de pe iarbă", "Mai în spate, fără grabă"])
    : ["Haos controlat", "Unii în față, alții pe iarbă"];

  // 2. The rarest artist (besides the set's) the most of you share: how few fans in the festival picked it.
  const picked = new Map<string, number>();
  const pickers = w.users.filter(u => w.fan(u.id).artists.size > 0);
  for (const u of pickers) for (const a of w.fan(u.id).artists) picked.set(a, (picked.get(a) ?? 0) + 1);
  const inSquad = new Map<string, number>();
  for (const f of fans) for (const a of f.artists) if (a !== set.artist_id && name.has(a)) inSquad.set(a, (inSquad.get(a) ?? 0) + 1);
  const [rare, rareN] = [...inSquad].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || picked.get(a[0])! - picked.get(b[0])!)[0] ?? [];
  const rarePct = rare && Math.max(1, Math.round(100 * picked.get(rare)! / pickers.length));

  // 3. Rank among every squad of 2+ by average taste overlap between members.
  const overlap = (ids: string[]) => {
    let sum = 0, pairs = 0;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { sum += jaccard(w.fan(ids[i]).artists, w.fan(ids[j]).artists); pairs++; }
    return pairs ? sum / pairs : 0;
  };
  const scores = w.crews.map(c => w.crewMembers(c.id)).filter(m => m.length >= 2).map(overlap);
  const mine = overlap(members);
  const rank = 1 + scores.filter(s => s > mine).length;
  const top = Math.max(1, Math.ceil(100 * rank / Math.max(1, scores.length)));

  return (
    <Screen title="Recap-ul squad-ului" back={`/crews/set/${crew!.set_id}`}
      action={<ShareButton text={`Squad-ul nostru de la ${set.artists.name}: „${type}”. ${top <= 50 ? `Top ${top}% din festival. ` : ""}#NIBIRUSquad`} />}>
      {/* A festival ticket stub: photo on top, tear line, ticket fields on paper, squad + barcode at the bottom. */}
      <div className="animate-rise mx-auto w-full max-w-[340px] -rotate-1 drop-shadow-[0_20px_40px_#ff93d930]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-t-[20px] bg-[radial-gradient(circle_at_30%_10%,#f2a7d8_0%,#5b2a4f_55%,#000_100%)]">
          {set.artists.image_url && <img src={set.artists.image_url} alt="" className="absolute inset-0 size-full object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/40" />
          <span className="absolute inset-x-4 top-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-[.12em]">
            <span className="flex items-center gap-1.5"><img src="/app/assets/logo.png" alt="" className="size-5" />NIBIRU Squad</span>
            <span className="rounded-full bg-pink px-2 py-0.5 text-black">Admit {members.length}</span>
          </span>
          <span className="absolute inset-x-4 bottom-3">
            <span className="block text-[11px] font-bold uppercase tracking-[.12em] text-pink">Squad-ul de la {set.artists.name}</span>
            <b className="block text-[30px] leading-none">{type}</b>
            <span className="mt-1 block text-[13px] text-white/80">{typeHint}</span>
          </span>
        </div>
        {/* Tear line: dashed rule with two half-circle notches cut out of the sides (black = page background). */}
        <div className="relative h-5 bg-[#fff2fb]">
          <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-black/20" />
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-black" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-black" />
        </div>
        <div className="relative rounded-b-[20px] bg-[#fff2fb] px-5 pt-4 pb-5 text-black">
          {/* 5. Rubber stamp when the squad voted to stay together. */}
          {crew!.permanent && <span className="absolute top-2 right-3 rotate-[14deg] rounded-md border-[3px] border-pink-deep px-2 py-0.5 text-center text-[11px] font-black uppercase leading-tight tracking-[.12em] text-pink-deep opacity-85">Squad<br />permanent</span>}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 [&_dt]:text-[10px] [&_dt]:font-bold [&_dt]:uppercase [&_dt]:tracking-[.1em] [&_dt]:text-black/45 [&_dd]:leading-tight">
            {rare && <div className="col-span-2 pr-20"><dt>Artistul vostru rar</dt>
              <dd className="text-2xl font-black">{name.get(rare)}</dd>
              <dd className="mt-0.5 text-[12px] text-black/60">Doar {rarePct}% din festival îl ascultă. {rareN === members.length ? `Voi toți ${members.length}.` : `${rareN} din voi.`}</dd>
            </div>}
            <div><dt>Potrivire</dt>
              <dd className="text-2xl font-black text-pink-deep">{top <= 50 ? `Top ${top}%` : `#${rank}`}</dd>
              <dd className="mt-0.5 text-[12px] text-black/60">din {scores.length} squad-uri</dd>
            </div>
            <div><dt>Squad</dt>
              <dd className="text-2xl font-black">{members.length} străini</dd>
              <dd className="mt-0.5 text-[12px] text-black/60">care nu se știau</dd>
            </div>
          </dl>
          <p className="mt-4 text-[11px] leading-snug text-black/50">{fmtDay(set.day)} · {set.stage} · {place}, {fmtTime(crew!.meet_time)}</p>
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
