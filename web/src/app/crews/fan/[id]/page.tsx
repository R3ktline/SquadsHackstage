import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loadWorld, requireStep } from "@/lib/crews";
import { ageRange, jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, ProfileHead, fmtDay } from "../../ui";
import { Screen } from "../../shell";

// A squad mate's profile, laid out like your own, plus what makes it worth opening: how alike you are, what you share,
// what they'd put you onto, where they've been. Only for people you've been in a squad with (no browsing strangers).
export default async function FanPage({ params }: PageProps<"/crews/fan/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  if (id === me.id) redirect("/crews/profile");
  const w = await loadWorld();
  const u = w.userById.get(id);
  const myCrews = new Set(w.members.filter(m => m.user_id === me.id).map(m => m.crew_id));
  const together = w.members.filter(m => m.user_id === id && myCrews.has(m.crew_id));
  if (!u || !together.length) notFound();

  const them = w.fan(id), mine = w.fan(me.id);
  const pct = Math.round(100 * jaccard(mine.artists, them.artists));
  const db = supabaseAdmin();
  const [{ data: artists }, { data: sets }] = await Promise.all([
    db.from("artists").select("id, name, image_url").in("id", [...them.artists]),
    db.from("sets").select("id, day, artists(name, image_url)").in("id", together.map(m => m.set_id)),
  ]);
  const shared = (artists ?? []).filter(a => mine.artists.has(a.id));
  const discover = (artists ?? []).filter(a => !mine.artists.has(a.id));
  const been = [...w.beenOf.get(id) ?? []];
  const squads = w.members.filter(m => m.user_id === id).length;

  const pill = (a: { id: string; name: string; image_url: string | null }, hot = false) => (
    <li key={a.id} className={`flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1 ${hot ? "bg-pink/15 ring-1 ring-pink/60" : "bg-card"}`}>
      <Avatar name={a.name} image={a.image_url} size="size-7" /><span className="text-[13px] font-medium">{a.name}</span>
    </li>
  );

  return (
    <Screen title={u.first_name} back="/crews">
      <ProfileHead id={id} name={u.first_name} age={ageRange(them.age)} party={them.party} fanLevel={them.fanLevel} />

      {/* Three numbers about the two of you. */}
      <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
        {([[`${pct}%`, "gust comun"], [String(squads), squads === 1 ? "squad" : "squad-uri"], [String(been.length), been.length === 1 ? "festival" : "festivaluri"]] as const).map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-card px-2 py-3"><dd className="text-2xl font-black text-pink">{n}</dd><dt className="text-[12px] text-muted">{l}</dt></div>
        ))}
      </dl>

      {shared.length > 0 && <>
        <h2 className="section-title">Ce aveți în comun</h2>
        <ul className="flex flex-wrap gap-2">{shared.map(a => pill(a, true))}</ul>
      </>}

      {discover.length > 0 && <>
        <h2 className="section-title">{u.first_name} mai ascultă</h2>
        <ul className="flex flex-wrap gap-2">{discover.map(a => pill(a))}</ul>
      </>}

      <h2 className="section-title">Squad-uri împreună</h2>
      <ul className="space-y-2">
        {(sets ?? []).map(s => {
          const a = s.artists as unknown as { name: string; image_url: string | null };
          return (
            <li key={s.id}>
              <Link href={`/crews/set/${s.id}`} className="lift flex items-center gap-3 rounded-2xl bg-card p-3 hover:bg-raised">
                <Avatar name={a.name} image={a.image_url} size="size-10" />
                <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{a.name}</b><span className="meta">{fmtDay(s.day)}</span></span>
                <Icon name="arrow" className="size-4 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Festival passport: past festivals with a verified ticket. */}
      {been.length > 0 && <>
        <h2 className="section-title">Pașaport de festival</h2>
        <ul className="flex flex-wrap gap-2">
          {been.map(e => <li key={e} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-pink/50 px-3 py-1.5 text-[13px] font-medium"><Icon name="ticket" className="size-4 text-pink" />{e}</li>)}
        </ul>
      </>}
    </Screen>
  );
}
