import Link from "next/link";
import { notFound } from "next/navigation";
import { loadWorld, requireStep } from "@/lib/crews";
import { ageRange, closestMatches, jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelRequest, leaveCrew, requestCrew } from "../../actions";
import { Avatar, FAN_LEVELS, userAvatar, Icon, Screen, fmtDay, fmtTime } from "../../ui";
import SubmitButton from "../../SubmitButton";
import WaitForCrew from "./WaitForCrew";
import MatchRadar, { Burst } from "./MatchRadar";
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
      <Screen title={justFound ? "Ai squad" : "Squad-ul tău"} back="/crews" subtitle={<>{artist}, {when}</>}>
        <div className="flex items-center">
          <span className="relative flex">
          {[...members, me.id].map((uid, i) => (
            <span key={uid} className={`-ml-3 first:ml-0 ${justFound ? "animate-rise" : ""}`} style={{ animationDelay: `${i * 120}ms` }}>
              {uid === me.id
                ? <span className="grid size-14 place-items-center rounded-full bg-pink-deep text-sm font-medium ring-4 ring-black">Tu</span>
                : <Avatar name={w.userById.get(uid)!.first_name} image={userAvatar(uid)} size="size-14" className="shadow-[0_0_0_5px_#000] ring-2 ring-white" />}
            </span>
          ))}
          {justFound && <Burst />}
          </span>
          <span className="ml-4 text-sm text-muted">{members.length + 1} din {crew.size_limit} locuri</span>
        </div>

        <h2 className="section-title">Cu cine mergi</h2>
        <ul className="divide-y divide-line">
          {members.map(uid => {
            const u = w.userById.get(uid)!, f = w.fan(uid, id);
            const shared = [...f.artists].filter(a => meFan.artists.has(a)).map(a => artistName.get(a)).filter(Boolean);
            return (
              <li key={uid} className="flex items-center gap-3 py-3">
                <Avatar name={u.first_name} image={userAvatar(uid)} size="size-11" className="ring-2 ring-white" />
                <div className="min-w-0">
                  <b className="text-[15px]">{u.first_name}</b> <small className="ml-1 text-xs text-soft">{ageRange(f.age)} ani, {f.party}, {FAN_LEVELS[f.fanLevel - 1]?.[1]}</small>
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
            <li key={title} className="relative flex gap-3 pb-5 last:pb-0">
              {i < next.length - 1 && <span className="absolute top-10 bottom-1 left-[19px] w-px bg-raised" />}
              <span className={`grid size-10 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-sky text-black" : "bg-card text-soft"}`}><Icon name={icon} className="size-[18px]" /></span>
              <span className="pt-1"><b className="block text-[15px]">{title}</b><span className="text-[13px] text-muted">{text}</span></span>
            </li>
          ))}
        </ol>

        <form action={leaveCrew.bind(null, crew.id)} className="mt-8 border-t border-line pt-6">
          <SubmitButton pendingLabel="Ieșim…" className="btn-outline border-bad/60 text-bad hover:border-bad"
            confirm="Sigur ieși din squad? Locul tău se eliberează și nu mai vezi chatul.">
            <Icon name="x" className="size-4" />Ieși din squad
          </SubmitButton>
          <p className="mt-2 text-center text-xs text-muted">Locul tău trece la alt fan. Poți cere din nou squad la acest set din lineup.</p>
        </form>
      </Screen>
    );
  }

  if (waiting) {
    const others = w.attendance.filter(a => a.set_id === id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, id));
    const closest = closestMatches(meFan, others).filter(c => c.score > 0);
    return (
      <Screen step={me.onboarded ? undefined : 6} title="Îți căutăm squad-ul" back="/crews" subtitle={<>{artist}, {when}</>}
        action={<form action={cancelRequest.bind(null, id)}><SubmitButton pendingLabel="Anulăm…" className="btn-outline border-bad/60 text-bad hover:border-bad">Nu mai vreau squad</SubmitButton></form>}>
        <MatchRadar
          near={closest.slice(0, 3).map(c => ({ id: c.fan.id, name: w.userById.get(c.fan.id)!.first_name, pct: Math.round(100 * jaccard(meFan.artists, c.fan.artists)) }))}
          far={others.filter(o => !closest.slice(0, 3).some(c => c.fan.id === o.id)).slice(0, 8).map(f => ({ id: f.id, name: w.userById.get(f.id)!.first_name }))} />
        <p className="text-center text-lg font-medium">{others.length + 1 === 1 ? "1 fan caută" : `${others.length + 1}${(others.length + 1) % 100 >= 20 ? " de" : ""} fani caută`} squad la acest set</p>
        <ul className="mt-4 space-y-3 rounded-2xl bg-white/5 p-4 text-[15px] leading-snug text-soft">
          <li className="flex items-center gap-3"><Icon name="headphones" className="size-[18px] shrink-0 text-muted" />Te punem cu fani care ascultă ce asculți tu.</li>
          <li className="flex items-center gap-3"><Icon name="clock" className="size-[18px] shrink-0 text-muted" />Poate dura. Îți trimitem o notificare când ți-am găsit squad-ul.</li>
        </ul>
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
                  <Avatar name={w.userById.get(c.fan.id)!.first_name} image={userAvatar(c.fan.id)} size="size-10" className="ring-2 ring-white" />
                  <span className="min-w-0 flex-1"><b className="block text-[15px]">{w.userById.get(c.fan.id)!.first_name}</b><span className="text-[13px] text-soft">{ageRange(c.fan.age)} ani</span></span>
                  <span className="text-right text-xs text-soft"><b className="block text-base text-pink">{Math.round(100 * jaccard(meFan.artists, c.fan.artists))}%</b>gust comun</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Screen>
    );
  }

  return (
    <Screen step={me.onboarded ? undefined : 6} title={artist} back="/crews/lineup" subtitle={when}
      action={<form action={requestCrew.bind(null, id)}><SubmitButton pendingLabel="Trimitem cererea…">Vreau squad la acest set</SubmitButton></form>}
      actionHint="Te alocăm într-un grup de 3–5 fani cu gusturi apropiate, de obicei în câteva secunde">
      <p className="text-[15px] text-soft">Încă nu ai cerut squad la acest concert.</p>
    </Screen>
  );
}
