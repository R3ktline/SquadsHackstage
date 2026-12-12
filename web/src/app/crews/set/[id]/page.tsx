import Link from "next/link";
import { notFound } from "next/navigation";
import { loadWorld, requireStep } from "@/lib/crews";
import { ageRange, closestMatches, jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelRequest, leaveCrew, requestCrew } from "../../actions";
import { Avatar, FAN_LEVELS, Icon, Screen, fans, fmtDay, fmtTime } from "../../ui";
import SubmitButton from "../../SubmitButton";
import WaitForCrew from "./WaitForCrew";
import WomenOnlyToggle from "./WomenOnlyToggle";

export default async function SetPage({ params }: PageProps<"/crews/set/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  const db = supabaseAdmin();
  const { data: set } = await db.from("sets").select("id, stage, day, start_time, artists(name)").eq("id", id).maybeSingle();
  if (!set) notFound();
  const w = await loadWorld();
  const artistName = new Map(((await db.from("artists").select("id, name")).data ?? []).map(a => [a.id, a.name]));
  const artist = (set.artists as unknown as { name: string }).name;
  const mine = w.members.find(m => m.set_id === id && m.user_id === me.id);
  const waiting = !mine && w.attendance.some(a => a.set_id === id && a.user_id === me.id);
  const meFan = w.fan(me.id, id);

  const when = <span>{fmtDay(set.day)}, {fmtTime(set.start_time)}, {set.stage}</span>;

  if (mine) {
    const crew = w.crews.find(c => c.id === mine.crew_id)!;
    const { data: mp } = await db.from("meet_points").select("label").eq("id", crew.meet_point_id).single();
    const members = w.crewMembers(crew.id).filter(uid => uid !== me.id);
    const justFound = Date.now() - Date.parse(mine.joined_at) < 90_000;
    // Who you go with first, the chat right under them, then the meeting in order.
    const next = [
      ["pin", `Vă vedeți la ${fmtTime(crew.meet_time)}`, mp?.label ?? ""],
      ["music", `${artist} începe la ${fmtTime(set.start_time)}`, set.stage],
    ] as const;
    return (
      <Screen step={6} title={justFound ? "Ai un crew!" : "Crew-ul tău"} back="/crews" subtitle={<>{artist}, {when}</>}>
        <div className="flex items-center">
          {[...members, me.id].map((uid, i) => (
            <span key={uid} className={`-ml-3 first:ml-0 ${justFound ? "animate-rise" : ""}`} style={{ animationDelay: `${i * 120}ms` }}>
              {uid === me.id
                ? <span className="grid size-14 place-items-center rounded-full bg-pink-deep text-sm font-bold ring-4 ring-black">Tu</span>
                : <Avatar name={w.userById.get(uid)!.first_name} size="size-14" className="ring-4 ring-black" />}
            </span>
          ))}
          <span className="ml-4 text-sm text-muted">{members.length + 1} din {crew.size_limit} locuri</span>
        </div>

        <h2 className="section-title">Cu cine mergi</h2>
        <ul className="divide-y divide-line">
          {members.map(uid => {
            const u = w.userById.get(uid)!, f = w.fan(uid, id);
            const shared = [...f.artists].filter(a => meFan.artists.has(a)).map(a => artistName.get(a)).filter(Boolean);
            return (
              <li key={uid} className="flex items-center gap-3 py-3">
                <Avatar name={u.first_name} size="size-11" />
                <div className="min-w-0">
                  <b className="text-[15px]">{u.first_name}</b> <small className="ml-1 text-xs text-[#aaa]">{ageRange(f.age)} ani, {f.party}, {FAN_LEVELS[f.fanLevel - 1]?.[1]}</small>
                  <div className="mt-1 flex flex-wrap gap-1">{shared.map(a => <span key={a} className="chip">{a}</span>)}</div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href={`/crews/chat/${crew.id}`} className="btn mt-4"><Icon name="chat" className="size-4" />Scrie-le în chat</Link>

        <h2 className="section-title">Cum vă întâlniți</h2>
        <ol className="space-y-0">
          {next.map(([icon, title, text], i) => (
            <li key={title} className="relative flex gap-3.5 pb-5 last:pb-0">
              {i < next.length - 1 && <span className="absolute top-10 bottom-1 left-[19px] w-px bg-line" />}
              <span className={`grid size-10 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-sky text-black" : "bg-card text-pink"}`}><Icon name={icon} className="size-[18px]" /></span>
              <span className="pt-1"><b className="block text-[15px]">{title}</b><span className="text-[13px] text-muted">{text}</span></span>
            </li>
          ))}
        </ol>

        <form action={leaveCrew.bind(null, crew.id)} className="mt-8 border-t border-line pt-6">
          <SubmitButton pendingLabel="Ieșim…" className="btn-outline border-bad/60 text-bad hover:border-bad"
            confirm="Sigur ieși din crew? Locul tău se eliberează și nu mai vezi chatul.">
            <Icon name="x" className="size-4" />Ieși din crew
          </SubmitButton>
          <p className="mt-2 text-center text-xs text-muted">Locul tău trece la alt fan. Poți cere din nou crew la acest set din lineup.</p>
        </form>
      </Screen>
    );
  }

  if (waiting) {
    const others = w.attendance.filter(a => a.set_id === id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, id));
    const closest = closestMatches(meFan, others).filter(c => c.score > 0);
    const orbit = others.slice(0, 7);
    return (
      <Screen step={6} title="Îți căutăm crew-ul" back="/crews" subtitle={<>{artist}, {when}</>}
        action={<form action={cancelRequest.bind(null, id)}><SubmitButton pendingLabel="Anulăm…" className="btn-outline">Nu mai vreau crew la acest set</SubmitButton></form>}>
        <div className="relative mx-auto my-4 grid size-64 place-items-center" aria-hidden>
          <span className="absolute inset-6 rounded-full border border-dashed border-lilac/40" />
          <span className="absolute inset-0 animate-orbit">
            {orbit.map((f, i) => {
              const deg = (360 / orbit.length) * i;
              return (
                <span key={f.id} className="absolute top-1/2 left-1/2 -mt-5 -ml-5" style={{ transform: `rotate(${deg}deg) translate(104px) rotate(${-deg}deg)` }}>
                  <span className="block animate-orbit-rev"><Avatar name={w.userById.get(f.id)!.first_name} size="size-10" className="opacity-80" /></span>
                </span>
              );
            })}
          </span>
          <span className="grid size-24 animate-glow place-items-center rounded-full bg-pink text-lg font-bold text-black">Tu</span>
        </div>
        <p className="text-center text-[15px] font-bold">{fans(others.length + 1, "fan a cerut", "fani au cerut")} crew la acest set</p>
        <p className="mx-auto mt-1 max-w-sm text-center text-[13px] text-muted">Te punem cu cei care ascultă ce asculți tu. Rămâi pe pagină: când crew-ul e gata, apare aici.</p>
        <WaitForCrew setIds={[id]} bar />
        {me.gender === "f" && (
          <WomenOnlyToggle setId={id} initial={w.attendance.find(a => a.set_id === id && a.user_id === me.id)?.women_only ?? me.women_only} />
        )}
        {closest.length > 0 && (
          <>
            <h2 className="section-title">Cei mai apropiați de gusturile tale</h2>
            <ul className="divide-y divide-line">
              {closest.map(c => (
                <li key={c.fan.id} className="flex items-center gap-3 py-3">
                  <Avatar name={w.userById.get(c.fan.id)!.first_name} size="size-10" />
                  <span className="text-sm"><b>{w.userById.get(c.fan.id)!.first_name}</b> <span className="text-xs text-[#aaa]">{ageRange(c.fan.age)} ani, {Math.round(100 * jaccard(meFan.artists, c.fan.artists))}% gust comun</span></span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Screen>
    );
  }

  return (
    <Screen step={6} title={artist} back="/crews/lineup" subtitle={when}
      action={<form action={requestCrew.bind(null, id)}><SubmitButton pendingLabel="Trimitem cererea…">Vreau crew la acest set</SubmitButton></form>}
      actionHint="Te alocăm într-un grup de 3–5 fani cu gusturi apropiate, de obicei în câteva secunde.">
      <p className="text-[15px] text-[#ccc]">Încă nu ai cerut crew la acest concert.</p>
    </Screen>
  );
}
