import Link from "next/link";
import { notFound } from "next/navigation";
import { eventOfSet, eventsOf, holdsTicket, isPast, loadWorld, requireStep } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { ageRange, closestMatches, jaccard } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelRequest, leaveCrew, requestCrew, voteAgain } from "../../actions";
import { Avatar, FAN_LEVELS, STAGE_PHOTO, userAvatar, Icon, buyUrl, fmtTime, untilMeet } from "../../ui";
import { Screen } from "../../shell";
import SubmitButton from "../../SubmitButton";
import WaitForCrew from "./WaitForCrew";
import MatchRadar, { Burst } from "./MatchRadar";
import WomenOnlyToggle from "./WomenOnlyToggle";

export default async function SetPage({ params }: PageProps<"/crews/set/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  const db = supabaseAdmin();
  const { data: set } = await db.from("sets").select("id, stage, day, start_time, end_time, artist_id, event, artists(name, event, spotify_id, playlist_url)").eq("id", id).maybeSingle();
  if (!set) notFound();
  const w = await loadWorld();
  const artistName = new Map(((await db.from("artists").select("id, name")).data ?? []).map(a => [a.id, a.name]));
  const { name: artist, spotify_id, playlist_url } = set.artists as unknown as { name: string; spotify_id: string | null; playlist_url: string | null };
  const event = eventOfSet(set);
  // Curated playlist when organizers set one, else the artist's Spotify page.
  const warmUp = playlist_url ?? (spotify_id && `https://open.spotify.com/artist/${spotify_id}`);
  const mine = w.members.find(m => m.set_id === id && m.user_id === me.id);
  const waiting = !mine && w.attendance.some(a => a.set_id === id && a.user_id === me.id);
  const meFan = w.fan(me.id, id);

  if (mine) {
    const crew = w.crews.find(c => c.id === mine.crew_id)!;
    const after = isPast(set);
    const [{ data: mp }, { data: vote }, { data: kept }] = await Promise.all([
      db.from("meet_points").select("label, stage").eq("id", crew.meet_point_id).single(),
      db.from("crew_votes").select("again").eq("crew_id", crew.id).eq("user_id", me.id).maybeSingle(),
      db.from("crews").select("permanent").eq("id", crew.id).single(),
    ]);
    const members = w.crewMembers(crew.id).filter(uid => uid !== me.id);
    // Spotify's public oEmbed gives the playlist (or artist) cover without auth; no cover just keeps the equalizer.
    const cover: string | null = !after && warmUp ? await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(warmUp)}`, { next: { revalidate: 86400 } })
      .then(r => r.ok ? r.json() : null).then(j => j?.thumbnail_url ?? null).catch(() => null) : null;
    const justFound = Date.now() - Date.parse(mine.joined_at) < 90_000;
    // Minutes the squad has together between meeting and the set.
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const together = mins(set.start_time) - mins(crew.meet_time);
    const photo = mp && STAGE_PHOTO[mp.stage];
    // Artists (besides the set's) everyone in the squad picked: said once above the list, not on every member.
    const common = new Set([...meFan.artists].filter(a => a !== set.artist_id && members.every(m => w.fan(m).artists.has(a))));
    return (
      <Screen title={after ? `Squad-ul de la ${artist}` : justFound ? "Ai un squad!" : "Squad-ul tău"} back="/crews" backFixed
        headerExtra={
          // Leaving: a door in the header, out of the way of the chat button; asks before it acts.
          <form action={leaveCrew.bind(null, crew.id)}>
            <SubmitButton pendingLabel="" confirm="Sigur ieși din squad? Locul tău se eliberează și nu mai vezi chatul."
              className="grid size-10 shrink-0 place-items-center rounded-full border-[1.5px] border-bad/50 text-bad transition hover:scale-110 hover:border-bad hover:bg-bad-bg active:scale-90">
              <Icon name="leave" className="size-5" /><span className="sr-only">Ieși din squad</span>
            </SubmitButton>
          </form>
        }
        action={<Link href={`/crews/chat/${crew.id}`} className="btn"><Icon name="chat" className="size-4" />Scrie-le în chat</Link>}>
        {/* Where and when you meet comes first: the venue's photo with the time on it (gray once it's over, like past sets on the hub). */}
        <div className="relative aspect-[16/9]">
          {/* Only the photo is clipped to the card, so the squad-found burst on the avatars can spill out. */}
          <span className="absolute inset-0 overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_30%_10%,#f2a7d8_0%,#5b2a4f_55%,#000_100%)]">
            {photo && <img src={photo} alt="" className={`absolute inset-0 size-full object-cover ${after ? "grayscale" : ""}`} />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10" />
          </span>
          <span className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-xs font-bold ${after ? "bg-black/60 text-white" : "bg-pink text-black"}`}>
            {after ? "V-ați văzut aici" : untilMeet(set.day, crew.meet_time)}
          </span>
          <span className="absolute top-3 right-3 flex">
            {[...members, me.id].map((uid, i) => (
              <span key={uid} className={`relative -ml-2.5 first:ml-0 ${justFound ? "animate-rise" : ""}`} style={{ animationDelay: `${i * 120}ms` }}>
                <Avatar name={w.userById.get(uid)!.first_name} image={userAvatar(uid)} size="size-10" className={uid === me.id ? "ring-2 ring-pink" : "ring-2 ring-black/70"} />
                {uid === me.id && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-pink px-1.5 text-[10px] font-bold text-black">Tu</span>}
                {uid === me.id && justFound && <Burst />}
              </span>
            ))}
          </span>
          <span className="absolute inset-x-4 bottom-3.5">
            <b className="block text-[40px] leading-none tabular-nums">{fmtTime(crew.meet_time)}</b>
            <span className="mt-1.5 flex items-center gap-1.5 text-[14px] text-white/90"><Icon name="pin" className="size-4 shrink-0 text-pink" />{mp?.label}</span>
          </span>
        </div>
        {/* From the meeting to the set: a pink line with the time you have together on it. */}
        <div className="relative ml-5 flex h-14 items-center border-l-2 border-dashed border-pink/50 pl-4">
          {together > 0 && <span className="rounded-full bg-raised px-2.5 py-1 text-xs text-muted"><Icon name="clock" className="mr-1 inline size-3.5 text-pink" />{together} min împreună înainte de set</span>}
        </div>
        <div className="flex items-center gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-pink ring-2 ring-pink/40"><Icon name="music" className="size-[18px]" /></span>
          <span><b className="block text-[15px]">{artist} {after ? "a cântat" : "începe"} la {fmtTime(set.start_time)}</b><span className="text-[13px] text-muted">{mp?.stage === set.stage ? "Chiar acolo" : set.stage}</span></span>
        </div>

        {/* Right under the set step, so it's on the first screen: warm up before you go. */}
        {!after && warmUp && (
          <a href={warmUp} target="_blank" rel="noopener noreferrer"
            className="lift group relative isolate mt-5 flex items-center gap-3.5 overflow-hidden rounded-2xl border border-line bg-card p-3">
            {/* The cover, blurred and dim, tints the card in the playlist's own colors instead of a fixed gradient. */}
            {cover && <img src={cover} alt="" aria-hidden className="absolute inset-0 -z-10 size-full scale-150 object-cover opacity-25 blur-2xl" />}
            {/* "Cover": equalizer bars bouncing like a track that's playing. */}
            <span aria-hidden className={`relative flex size-16 shrink-0 items-end justify-center gap-1 overflow-hidden rounded-xl bg-black/40 shadow-lg backdrop-blur ${cover ? "p-1.5" : "p-2.5"}`}>
              {cover && <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />}
              {/* Over a cover the bars shrink to a corner badge so the art stays visible. */}
              <span className={`relative flex items-end justify-center gap-1 ${cover ? "h-5 rounded-md bg-black/60 p-1" : "h-full"}`}>
                {(cover ? [0, 200, 400] : [0, 200, 400, 100, 300]).map(d => <span key={d} className={`h-full origin-bottom animate-eq rounded-full bg-pink ${cover ? "w-1" : "w-1.5"}`} style={{ animationDelay: `-${d}ms` }} />)}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="meta block">Playlist de încălzire</span>
              <b className="block truncate text-lg leading-tight">{artist}</b>
              {!playlist_url && <span className="block text-[13px] text-muted">Ascultă-l pe Spotify</span>}
            </span>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-pink text-black transition group-hover:scale-110 group-hover:shadow-[0_8px_24px_-6px_#ff93d9aa]">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-5 fill-current" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>
            </span>
          </a>
        )}

        <h2 className="section-title flex items-baseline justify-between">{after ? "Cu cine ai fost" : "Cu cine mergi"}<span className="text-[13px] font-normal text-muted">{members.length + 1} din {crew.size_limit} locuri</span></h2>
        {common.size > 0 && <p className="mb-1 text-[13px] text-muted">Ascultați toți: <b className="text-white">{[...common].map(a => artistName.get(a)).filter(Boolean).join(" · ")}</b></p>}
        <ul className="stagger divide-y divide-line">
          {members.map(uid => {
            const u = w.userById.get(uid)!, f = w.fan(uid, id);
            // What you share with this person beyond what the whole squad shares, rarest in the crew first, so each member gets different tags.
            const crewHas = (a: string) => members.filter(m => w.fan(m).artists.has(a)).length;
            const shared = [...f.artists].filter(a => a !== set.artist_id && !common.has(a) && meFan.artists.has(a))
              .sort((a, b) => crewHas(a) - crewHas(b)).slice(0, 3).map(a => artistName.get(a)).filter(Boolean);
            const been = [...w.beenOf.get(uid) ?? []];
            return (
              <li key={uid}>
                <Link href={`/crews/fan/${uid}`} className="group flex items-center gap-3 py-3">
                <Avatar name={u.first_name} image={userAvatar(uid)} size="size-11" className="ring-2 ring-white" />
                <div className="min-w-0 flex-1">
                  <b className="block text-[15px]">{u.first_name}</b><small className="meta block">{ageRange(f.age)} ani · {f.party} · {FAN_LEVELS[f.fanLevel - 1]?.[1]}</small>
                  {shared.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{shared.map(a => <span key={a} className="chip">{a}</span>)}</div>}
                  {/* Festival passport: festivals they've been to with a verified ticket. */}
                  {been.length > 0 && <p className="mt-1 flex items-center gap-1 text-[12px] text-muted"><Icon name="ticket" className="size-3.5 shrink-0 text-pink" />A mai fost la {been.join(", ")}</p>}
                </div>
                <Icon name="arrow" className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-pink" />
                </Link>
              </li>
            );
          })}
        </ul>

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

      </Screen>
    );
  }

  if (w.blocked(me.id)) return (
    <Screen title={artist} back="/crews/lineup">
      <p className="msg-bad">Contul tău a fost restricționat după rapoarte confirmate de organizatori: nu mai poți cere squad-uri noi și nu mai poți scrie în chat.</p>
    </Screen>
  );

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

  const { hosted } = await getBrand();
  if (!holdsTicket(hosted, me.email, event, (await eventsOf([me.id])).get(me.id)!)) return (
    <Screen title={artist} back="/crews/lineup"
      action={event && <a href={buyUrl(hosted, event)} className="btn"><Icon name="ticket" className="size-4" />Ia bilet la {event}</a>}>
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
