import Link from "next/link";
import { notFound } from "next/navigation";
import { eventsOf, isPast, loadWorld, requireStep } from "@/lib/crews";
import { ageRange, closestMatches, jaccard } from "@/lib/matching";
import { hasTicketFor } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelRequest, leaveCrew, requestCrew, voteAgain } from "../../actions";
import { Avatar, FAN_LEVELS, userAvatar, Icon, Screen, fmtTime, ticketUrl } from "../../ui";
import SubmitButton from "../../SubmitButton";
import WaitForCrew from "./WaitForCrew";
import MatchRadar, { Burst } from "./MatchRadar";
import WomenOnlyToggle from "./WomenOnlyToggle";

export default async function SetPage({ params }: PageProps<"/crews/set/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  const db = supabaseAdmin();
  const { data: set } = await db.from("sets").select("id, stage, day, start_time, end_time, artist_id, artists(name, event, spotify_id, playlist_url)").eq("id", id).maybeSingle();
  if (!set) notFound();
  const w = await loadWorld();
  const artistName = new Map(((await db.from("artists").select("id, name")).data ?? []).map(a => [a.id, a.name]));
  const { name: artist, event, spotify_id, playlist_url } = set.artists as unknown as { name: string; event: string | null; spotify_id: string | null; playlist_url: string | null };
  // Curated playlist when organizers set one, else the artist's Spotify page.
  const warmUp = playlist_url ?? (spotify_id && `https://open.spotify.com/artist/${spotify_id}`);
  const mine = w.members.find(m => m.set_id === id && m.user_id === me.id);
  const waiting = !mine && w.attendance.some(a => a.set_id === id && a.user_id === me.id);
  const meFan = w.fan(me.id, id);

  if (mine) {
    const crew = w.crews.find(c => c.id === mine.crew_id)!;
    const after = isPast(set);
    const [{ data: mp }, { data: vote }, { data: kept }] = await Promise.all([
      db.from("meet_points").select("label").eq("id", crew.meet_point_id).single(),
      db.from("crew_votes").select("again").eq("crew_id", crew.id).eq("user_id", me.id).maybeSingle(),
      db.from("crews").select("permanent").eq("id", crew.id).single(),
    ]);
    const members = w.crewMembers(crew.id).filter(uid => uid !== me.id);
    // Spotify's public oEmbed gives the playlist (or artist) cover without auth; no cover just keeps the equalizer.
    const cover: string | null = !after && warmUp ? await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(warmUp)}`, { next: { revalidate: 86400 } })
      .then(r => r.ok ? r.json() : null).then(j => j?.thumbnail_url ?? null).catch(() => null) : null;
    const justFound = Date.now() - Date.parse(mine.joined_at) < 90_000;
    // Who you go with first, the chat right under them, then the meeting in order.
    const next = after ? [
      ["pin", `V-ați văzut la ${fmtTime(crew.meet_time)}`, mp?.label ?? ""],
      ["music", `${artist} a cântat la ${fmtTime(set.start_time)}`, set.stage],
    ] as const : [
      ["pin", `Vă vedeți la ${fmtTime(crew.meet_time)}`, mp?.label ?? ""],
      ["music", `${artist} începe la ${fmtTime(set.start_time)}`, set.stage],
    ] as const;
    return (
      <Screen title={after ? `Squad-ul de la ${artist}` : justFound ? "Ai un squad!" : "Squad-ul tău"} back="/crews" backFixed>
        <div className="flex items-center">
          <span className="relative flex">
          {[...members, me.id].map((uid, i) => (
            <span key={uid} className={`-ml-3 first:ml-0 ${justFound ? "animate-rise" : ""}`} style={{ animationDelay: `${i * 120}ms` }}>
              {uid === me.id
                ? <span className="grid size-14 place-items-center rounded-full bg-pink-deep text-sm font-bold ring-4 ring-black">Tu</span>
                : <Avatar name={w.userById.get(uid)!.first_name} image={userAvatar(uid)} size="size-14" className="shadow-[0_0_0_5px_#000] ring-2 ring-white" />}
            </span>
          ))}
          {justFound && <Burst />}
          </span>
          <span className="ml-4 text-sm text-muted">{members.length + 1} din {crew.size_limit} locuri</span>
        </div>

        <h2 className="section-title">{after ? "Cu cine ai fost" : "Cu cine mergi"}</h2>
        <ul className="stagger divide-y divide-line">
          {members.map(uid => {
            const u = w.userById.get(uid)!, f = w.fan(uid, id);
            // The set's artist and artists the whole crew shares say nothing about this person: show what you share with them
            // that's rarest in the crew first, so each member gets different tags.
            const crewHas = (a: string) => members.filter(m => w.fan(m).artists.has(a)).length;
            const shared = [...f.artists].filter(a => a !== set.artist_id && meFan.artists.has(a))
              .sort((a, b) => crewHas(a) - crewHas(b)).slice(0, 3).map(a => artistName.get(a)).filter(Boolean);
            return (
              <li key={uid} className="flex items-center gap-3 py-3">
                <Avatar name={u.first_name} image={userAvatar(uid)} size="size-11" className="ring-2 ring-white" />
                <div className="min-w-0">
                  <b className="block text-[15px]">{u.first_name}</b><small className="meta block">{ageRange(f.age)} ani · {f.party} · {FAN_LEVELS[f.fanLevel - 1]?.[1]}</small>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {shared.map(a => <span key={a} className="chip">{a}</span>)}
                    {/* Festival passport: festivals they've been to with a verified ticket. */}
                    {[...w.beenOf.get(uid) ?? []].map(e => <span key={e} className="chip inline-flex items-center gap-1 border-sky/60 text-sky"><Icon name="ticket" className="size-3" />{e}</span>)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href={`/crews/chat/${crew.id}`} className="btn mt-4"><Icon name="chat" className="size-4" />Scrie-le în chat</Link>

        <h2 className="section-title">{after ? "Cum v-ați întâlnit" : "Cum vă întâlniți"}</h2>
        <ol className="space-y-0">
          {next.map(([icon, title, text], i) => (
            <li key={title} className="relative flex items-center gap-3.5 pb-5 last:pb-0">
              {/* Runs from this circle's centre into the next one; the circles sit on top, so it joins them with no gap. */}
              {i < next.length - 1 && <span className="absolute top-1/2 -bottom-1/2 left-[19px] w-0.5 rounded-full bg-gradient-to-b from-pink to-pink/30" />}
              <span className={`relative grid size-10 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-pink text-black shadow-[0_0_18px_-2px_#ff93d980]" : "bg-card text-pink ring-2 ring-pink/40"}`}><Icon name={icon} className="size-[18px]" /></span>
              <span><b className="block text-[15px]">{title}</b><span className="text-[13px] text-muted">{text}</span></span>
            </li>
          ))}
        </ol>

        {!after && warmUp && (
          <a href={warmUp} target="_blank" rel="noopener noreferrer"
            className="lift group relative mt-8 flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-pink-deep/90 via-lilac/70 to-card p-4">
            {/* "Cover": equalizer bars bouncing like a track that's playing. */}
            <span aria-hidden className={`relative flex size-20 shrink-0 items-end justify-center gap-1 overflow-hidden rounded-xl bg-black/40 shadow-lg backdrop-blur ${cover ? "p-2" : "p-3"}`}>
              {cover && <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />}
              {/* Over a cover the bars shrink to a corner badge so the art stays visible. */}
              <span className={`relative flex items-end justify-center gap-1 ${cover ? "h-5 rounded-md bg-black/60 p-1" : "h-full"}`}>
                {(cover ? [0, 200, 400] : [0, 200, 400, 100, 300]).map(d => <span key={d} className={`h-full origin-bottom animate-eq rounded-full bg-pink ${cover ? "w-1" : "w-1.5"}`} style={{ animationDelay: `-${d}ms` }} />)}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="meta block text-white/80">Playlist de încălzire</span>
              <b className="block truncate text-xl leading-tight">{artist}</b>
              {!playlist_url && <span className="mt-1 block text-[13px] text-white/80">Ascultă-l pe Spotify</span>}
            </span>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-110">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-5 fill-current" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>
            </span>
          </a>
        )}

        {after && vote?.again !== false && (
          <section className="card mt-8">
            <b className="block text-[17px]">Ai mai merge cu ei?</b>
            <p className="mt-1 text-[13px] text-muted">Votul tău rămâne secret. Dacă destui zic da, squad-ul rămâne împreună și chatul rămâne deschis.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {([[true, "Da, aș mai merge"], [false, "Nu"]] as const).map(([again, text]) => (
                <form key={text} action={voteAgain.bind(null, crew.id, again)}>
                  <SubmitButton pendingLabel="Salvăm…" className={vote?.again === again ? "btn" : "btn-outline"}>{text}</SubmitButton>
                </form>
              ))}
            </div>
            {kept?.permanent && <p className="mt-3 rounded-xl bg-ok-bg p-3.5 text-[13px] leading-snug text-ok">Squad-ul rămâne împreună. Vă anunțăm când cineva din squad își ia bilet la alt festival.</p>}
          </section>
        )}

        <form action={leaveCrew.bind(null, crew.id)} className="mt-8 border-t border-line pt-6">
          <SubmitButton pendingLabel="Ieșim…" className="btn-outline border-bad/60 text-bad hover:border-bad"
            confirm="Sigur ieși din squad? Locul tău se eliberează și nu mai vezi chatul.">
            <Icon name="x" className="size-4" />Ieși din squad
          </SubmitButton>
        </form>
      </Screen>
    );
  }

  if (waiting) {
    const others = w.attendance.filter(a => a.set_id === id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, id));
    const closest = closestMatches(meFan, others).filter(c => c.score > 0);
    return (
      <Screen step={me.onboarded ? undefined : 6} title="Îți căutăm squad-ul" back="/crews" backFixed
        action={<form action={cancelRequest.bind(null, id)}><SubmitButton pendingLabel="Anulăm…" className="btn-outline border-bad/60 text-bad hover:border-bad">Nu mai vreau squad</SubmitButton></form>}>
        <MatchRadar
          near={closest.slice(0, 3).map(c => ({ id: c.fan.id, name: w.userById.get(c.fan.id)!.first_name, pct: Math.round(100 * jaccard(meFan.artists, c.fan.artists)) }))}
          far={others.filter(o => !closest.slice(0, 3).some(c => c.fan.id === o.id)).slice(0, 8).map(f => ({ id: f.id, name: w.userById.get(f.id)!.first_name }))} />
        <p className="text-center text-lg font-bold">{others.length + 1 === 1 ? "1 fan caută" : `${others.length + 1}${(others.length + 1) % 100 >= 20 ? " de" : ""} fani caută`} squad la acest set</p>
        <ul className="mt-4 space-y-3 rounded-2xl bg-white/5 p-4 text-[15px] leading-snug text-[#e6e6e6]">
          <li className="flex items-center gap-3"><Icon name="headphones" className="size-5 text-pink" />Te punem cu fani care ascultă ce asculți tu.</li>
          <li className="flex items-center gap-3"><Icon name="clock" className="size-5 text-pink" />Poate dura. Îți trimitem o notificare când ți-am găsit squad-ul.</li>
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
                  <span className="min-w-0 flex-1"><b className="block text-[15px]">{w.userById.get(c.fan.id)!.first_name}</b><span className="text-[13px] text-[#c8c8c8]">{ageRange(c.fan.age)} ani</span></span>
                  <span className="text-right text-xs text-[#c8c8c8]"><b className="block text-base text-pink">{Math.round(100 * jaccard(meFan.artists, c.fan.artists))}%</b>gust comun</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Screen>
    );
  }

  if (!hasTicketFor(me.email, event, (await eventsOf([me.id])).get(me.id)!)) return (
    <Screen title={artist} back="/crews/lineup"
      action={event && <a href={ticketUrl(event)} className="btn"><Icon name="ticket" className="size-4" />Ia bilet la {event}</a>}>
      <p className="text-[15px] text-[#fff2fb]/80">Ai nevoie de bilet la {event ?? "acest eveniment"} ca să ceri squad la acest set.</p>
    </Screen>
  );

  return (
    <Screen step={me.onboarded ? undefined : 6} title={artist} back="/crews/lineup"
      action={<form action={requestCrew.bind(null, id)}><SubmitButton pendingLabel="Trimitem cererea…">Vreau squad la acest set</SubmitButton></form>}>
      <p className="text-[15px] text-[#fff2fb]/80">Încă nu ai cerut squad la acest concert.</p>
    </Screen>
  );
}
