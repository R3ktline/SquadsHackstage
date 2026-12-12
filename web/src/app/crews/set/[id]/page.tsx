import Link from "next/link";
import { notFound } from "next/navigation";
import { loadWorld, requireStep } from "@/lib/crews";
import { ageRange, closestMatches, jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelRequest, leaveCrew, requestCrew } from "../../actions";
import { Avatar, Header, Icon, fmtDay, fmtTime, step } from "../../ui";
import WaitForCrew from "./WaitForCrew";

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

  let body: React.ReactNode;
  if (mine) {
    const crew = w.crews.find(c => c.id === mine.crew_id)!;
    const { data: mp } = await db.from("meet_points").select("label").eq("id", crew.meet_point_id).single();
    const members = w.crewMembers(crew.id).filter(uid => uid !== me.id);
    const justFound = Date.now() - Date.parse(mine.joined_at) < 90_000;
    body = (
      <>
        {justFound && (
          <p className="mb-3 flex items-center gap-2 rounded-xl bg-ok-bg p-3.5 text-[13px] font-bold text-ok">
            <Icon name="check" className="size-5" /> Ți-am găsit crew-ul! Vă vedeți la punctul de întâlnire.
          </p>
        )}
        <div className="flex gap-3 rounded-2xl border-[1.5px] border-sky p-4 text-[13px] leading-snug text-[#ccc]">
          <Icon name="pin" className="size-6 text-sky" />
          <div>
            <b className="block text-[15px] text-white">Punct de întâlnire · {fmtTime(crew.meet_time)}</b>
            {mp?.label}
            <span className="mt-1 block text-xs text-muted">Cu 30 de minute înainte de set, într-un loc public, lângă echipa festivalului.</span>
          </div>
        </div>
        <h2 className="mt-6 mb-1 text-sm font-medium text-[#aaa]">Crew-ul tău · {members.length + 1} din {crew.size_limit}</h2>
        <ul>
          {members.map(uid => {
            const u = w.userById.get(uid)!, f = w.fan(uid, id);
            const shared = [...f.artists].filter(a => meFan.artists.has(a)).map(a => artistName.get(a)).filter(Boolean);
            return (
              <li key={uid} className="flex items-center gap-3 border-b border-line py-3">
                <Avatar name={u.first_name} size="size-11" />
                <div className="min-w-0">
                  <b className="text-[14px]">{u.first_name}</b> <small className="ml-1 text-xs text-[#aaa]">{ageRange(f.age)} ani · {f.party === "chill" ? "chill" : "activ"} · fan {f.fanLevel}/5</small>
                  <div className="mt-1 flex flex-wrap gap-1">{shared.map(a => <span key={a} className="chip">{a}</span>)}</div>
                </div>
              </li>
            );
          })}
          <li className="flex items-center gap-3 py-3">
            <span className="grid size-11 place-items-center rounded-full bg-pink-deep text-sm font-bold">Tu</span>
            <span className="text-sm">Tu · <span className="text-[#aaa]">bilet verificat · 18+</span></span>
          </li>
        </ul>
        <Link href={`/crews/chat/${crew.id}`} className="btn mt-4"><Icon name="chat" className="size-4" /> Deschide chatul crew-ului</Link>
        <form action={leaveCrew.bind(null, crew.id)}><button className="btn-outline mt-2.5">Ieși din crew</button></form>
      </>
    );
  } else if (waiting) {
    const others = w.attendance.filter(a => a.set_id === id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, id));
    const closest = closestMatches(meFan, others).filter(c => c.score > 0);
    body = (
      <>
        <WaitForCrew setId={id} seconds={4} />
        <div className="msg-info flex items-start gap-3"><Icon name="clock" className="mt-0.5 size-5 animate-pulse text-pink" />
          <span>
            <b className="block text-white">Te căutăm un crew…</b>
            Formăm crew-urile în runde, la câteva secunde. Rămâi pe pagină: se actualizează singură.
            <span className="mt-1.5 block text-xs text-muted">{others.length + 1} fani au cerut crew la acest set</span>
          </span>
        </div>
        {!closest.length && <p className="mt-4 text-[13px] text-muted">Încă nu a cerut nimeni cu gusturi apropiate un crew la acest set.</p>}
        {closest.length > 0 && (
          <>
            <h2 className="mt-6 mb-1 text-sm font-medium text-[#aaa]">Cele mai apropiate potriviri</h2>
            <ul>
              {closest.map(c => (
                <li key={c.fan.id} className="flex items-center gap-3 border-b border-line py-3">
                  <Avatar name={w.userById.get(c.fan.id)!.first_name} size="size-11" />
                  <span className="text-sm"><b>{w.userById.get(c.fan.id)!.first_name}</b> <span className="text-xs text-[#aaa]">{ageRange(c.fan.age)} ani · {Math.round(100 * jaccard(meFan.artists, c.fan.artists))}% gust comun</span></span>
                </li>
              ))}
            </ul>
          </>
        )}
        <form action={cancelRequest.bind(null, id)}><button className="btn-outline mt-5">Nu mai vreau crew la acest set</button></form>
      </>
    );
  } else {
    body = (
      <form action={requestCrew.bind(null, id)}>
        <p className="msg-info mb-4">Cere un crew și te alocăm automat într-un grup de 3–5 fani cu gusturi apropiate.</p>
        <button className="btn">Vreau crew</button>
      </form>
    );
  }

  return (
    <>
      <Header title={mine ? "Crew-ul tău" : artist} back="/crews/lineup" step={step(6, `${artist} · ${fmtDay(set.day)}, ${fmtTime(set.start_time)} · ${set.stage}`)} />
      {body}
    </>
  );
}
