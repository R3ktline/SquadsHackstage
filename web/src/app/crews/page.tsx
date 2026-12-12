import Link from "next/link";
import { redirect } from "next/navigation";
import { eventsOf, genresByFan, isPast, getMe, loadWorld, type Me } from "@/lib/crews";
import { beenTo, MIN_SCORE, score, setMatch } from "@/lib/matching";
import { requestCrew } from "./actions";
import SubmitButton from "./SubmitButton";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, RuleList, Screen, StatusPill, fans, fmtDay, fmtTime, userAvatar } from "./ui";
import TicketForm from "./TicketForm";
import WaitForCrew from "./set/[id]/WaitForCrew";

const nextStep = (me: Me) => (!me.agreed_conduct || !me.gender ? 3 : me.lineupPicks < 3 ? 4 : 5);
const STEP_URL = ["", "/crews", "/crews?pas=bilet", "/crews/profile", "/crews/artists", "/crews/lineup"];

const HOW = [
  ["ticket", "Te conectezi cu biletul", "Doar deținătorii de bilet, 18+."],
  ["music", "Alegi ce asculți și seturile", "Spui la ce concerte vrei squad."],
  ["users", "Primești squad-ul în câteva secunde", "3–5 fani cu gusturi apropiate, un loc de întâlnire public și un chat de grup."],
] as const;

// The event's page in the NIBIRU app opens at its tickets (#event/<slug>); same slug rule as public/app/index.html.
const eventSlug = (name: string) => name.toLowerCase().replace(/ 20\d\d$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Buying happens in the NIBIRU app: Crews only sends the fan to its festivals screen.
function BuyTicket({ text = "Squad-urile sunt pentru fanii cu bilet. Îl cumperi direct din aplicația NIBIRU." }: { text?: string }) {
  return (
    <div className="card flex flex-col gap-3">
      <span className="flex gap-3"><Icon name="ticket" className="size-5 shrink-0 text-pink" /><span><b className="block text-[15px]">N-ai bilet?</b><span className="text-[13px] text-muted">{text}</span></span></span>
      <a href="/app/index.html#events" className="btn-outline">Cumpără bilet</a>
    </div>
  );
}

export default async function CrewsHome({ searchParams }: PageProps<"/crews">) {
  const me = await getMe();
  if (!me?.verified) {
    // How it works, then the rules (both step 1); accepting the rules opens the login with the ticket.
    const { pas, cont } = await searchParams;
    if (pas === "bilet") {
      return (
        <Screen step={2} title="Conectează-te cu biletul" back="/crews?pas=reguli">
          <TicketForm />
        </Screen>
      );
    }
    if (pas === "reguli") {
      return (
        <Screen step={1} title="Regulile squad-urilor" back="/crews"
          action={<Link href="/crews?pas=bilet" className="btn"><Icon name="check" className="size-4" />Accept regulile, continuă</Link>}>
          <RuleList />
        </Screen>
      );
    }
    return (
      <Screen step={1} title="Găsește-ți squad-ul" back="/app/index.html#home"
        action={<Link href="/crews?pas=reguli" className="btn">Continuă<Icon name="arrow" className="size-4" /></Link>}>
        <h2 className="section-title mt-0">Cum funcționează</h2>
        <ol className="space-y-3">
          {HOW.map(([icon, title, text], i) => (
            <li key={title} className="flex items-center gap-3.5 animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-card text-pink">
                <Icon name={icon} />
                <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-black">{i + 1}</span>
              </span>
              <span><b className="block text-[15px]">{title}</b><span className="text-[13px] text-muted">{text}</span></span>
            </li>
          ))}
        </ol>
        <div className="mt-6"><BuyTicket {...(cont === "fara-bilet" && { text: "Contul tău NIBIRU nu are bilet la festival. Cumpără unul din aplicație sau intră cu codul de pe bilet." })} /></div>
      </Screen>
    );
  }

  if (!me.adult) {
    return (
      <Screen step={1} title="Squad-urile sunt doar pentru 18+" back="/app/index.html#home"
        action={<Link href="/crews/lineup" className="btn">Vezi lineup-ul</Link>}>
        <p className="msg-bad">Biletul tău arată că ai sub 18 ani. Poți vedea lineup-ul, dar nu poți intra într-un squad.</p>
      </Screen>
    );
  }

  const step = nextStep(me);
  // Not set up yet: straight back to the step where they left off (the Crew tab and the app card both land here).
  if (step < 5) redirect(STEP_URL[step]);

  // Set up: the hub with every crew and request.
  const [w, { data: sets }, { data: mps }] = await Promise.all([
    loadWorld(),
    supabaseAdmin().from("sets").select("id, stage, day, start_time, end_time, artist_id, artists(name, image_url)"),
    supabaseAdmin().from("meet_points").select("id, label"),
  ]);
  const setById = new Map((sets ?? []).map(s => [s.id, { ...s, artist: s.artists as unknown as { name: string; image_url: string | null } }]));
  const label = new Map((mps ?? []).map(m => [m.id, m.label]));
  const crews = w.members.filter(m => m.user_id === me.id).map(m => ({ set: setById.get(m.set_id)!, crew: w.crews.find(c => c.id === m.crew_id)! }))
    .sort((a, b) => (a.set.day + a.set.start_time).localeCompare(b.set.day + b.set.start_time));
  const placed = new Set(crews.map(c => c.set.id));
  // Crews that stayed together after the festival, and the other NIBIRU events their members hold tickets for.
  // Counts only, never who: "2 din squad au bilet la Galaxia Festival 2027".
  // Crews you said "Nu" to: no more asking, and they don't count as yours to follow even if the others stay.
  const saidNo = new Set((await supabaseAdmin().from("crew_votes").select("crew_id").eq("user_id", me.id).eq("again", false)).data?.map(v => v.crew_id));
  const kept = crews.filter(c => c.crew.permanent && !saidNo.has(c.crew.id));
  const mates = [...new Set(kept.flatMap(c => w.crewMembers(c.crew.id)))];
  const tickets = mates.length ? await eventsOf(mates) : new Map<string, Set<string>>();
  const mine = tickets.get(me.id) ?? new Set<string>();
  // One row per event: how many of your crew-mates hold a ticket, and from which crews (by artist).
  const byEvent = new Map<string, { fans: Set<string>; from: Set<string> }>();
  const year = Number(w.festival.start_date.slice(0, 4));
  for (const { set, crew } of kept) for (const uid of w.crewMembers(crew.id)) if (uid !== me.id) for (const e of tickets.get(uid) ?? []) {
    if (beenTo(e, year)) continue; // past editions are the passport, not a reunion

    const g = byEvent.get(e) ?? byEvent.set(e, { fans: new Set(), from: new Set() }).get(e)!;
    g.fans.add(uid); g.from.add(set.artist.name);
  }
  const going = [...byEvent].map(([event, g]) => ({ event, n: g.fans.size, from: [...g.from].join(", "), have: mine.has(event) })).sort((a, b) => b.n - a.n);
  // Announcements by taste: other NIBIRU events this year with artists in genres you listen to, and how many fans with
  // your taste already hold a ticket. Anonymous counts only. Events you hold a ticket for are left out.
  const [genres, { data: catalog }, { data: holders }, myTickets] = await Promise.all([
    genresByFan(),
    supabaseAdmin().from("artists").select("id, name, genre, event").like("event", `% ${year}`),
    supabaseAdmin().from("event_tickets").select("user_id, event").like("event", `% ${year}`),
    eventsOf([me.id]),
  ]);
  const myGenres = genres.get(me.id) ?? new Set<string>(), myPicks = new Set(me.picks.map(p => p.artist_id));
  const forYou = [...new Set((catalog ?? []).map(a => a.event!))]
    .filter(e => !myTickets.get(me.id)?.has(e))
    .map(event => {
      const liked = (catalog ?? []).filter(a => a.event === event && myGenres.has(a.genre))
        .sort((a, b) => Number(myPicks.has(b.id)) - Number(myPicks.has(a.id)));
      const fans = new Set((holders ?? []).filter(h => h.event === event && h.user_id !== me.id && [...genres.get(h.user_id) ?? []].some(g => myGenres.has(g))).map(h => h.user_id));
      return { event, genre: liked[0]?.genre, artists: liked.slice(0, 3).map(a => a.name), fans: fans.size };
    })
    .filter(e => e.artists.length).sort((a, b) => b.fans - a.fans).slice(0, 3);

  // One page: upcoming crews, then the last 3 past ones (the rest fold), then where your crews go next.
  // A sticky menu jumps to each part. Past = the set has ended (see isPast).
  const past = crews.filter(c => isPast(c.set)).reverse(), upcoming = crews.filter(c => !isPast(c.set));
  const waiting = w.attendance.filter(a => a.user_id === me.id && !placed.has(a.set_id)).map(a => setById.get(a.set_id)!);
  const [hero, ...laterCrews] = upcoming;
  // Nothing coming up: suggest the best-matching sets right here instead of an empty card (same ranking as the lineup).
  const meFan = w.fan(me.id), asked = new Set(w.attendance.filter(a => a.user_id === me.id).map(a => a.set_id));
  const suggested = hero || waiting.length ? [] : [...setById.values()].filter(s => !isPast(s) && !asked.has(s.id)).map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, s.id));
    return { ...s, match: setMatch(meFan, s.artist_id, others), similar: others.filter(o => score(meFan, o) >= MIN_SCORE).length };
  }).filter(s => s.match > 0).sort((a, b) => b.match - a.match).slice(0, 4);
  const met = new Set(past.flatMap(c => w.crewMembers(c.crew.id)).filter(uid => uid !== me.id));
  const stats = [[crews.length, "squad-uri"], [met.size, "oameni cunoscuți"], [w.beenOf.get(me.id)?.size ?? 0, "festivaluri"]] as const;
  const crewCard = ({ set, crew }: (typeof crews)[number]) => {
    const after = isPast(set);
    const [place, ...near] = (label.get(crew.meet_point_id) ?? "").split(", ");
    return (
      <li key={crew.id}>
        <Link href={`/crews/set/${set.id}`} className={`lift block rounded-2xl bg-card p-4 ${after ? "opacity-80" : ""}`}>
          <div className="flex items-center gap-3">
            <Avatar name={set.artist.name} image={set.artist.image_url} size={`size-11 ${after ? "grayscale" : ""}`} />
            <div className="min-w-0 flex-1"><b className="block truncate">{set.artist.name}</b><span className="meta">{fmtDay(set.day)} · {fmtTime(set.start_time)}</span></div>
          </div>
          {/* A past meeting is history: say whether the crew stays, or ask. */}
          {after ? (
            saidNo.has(crew.id) ? null : crew.permanent
              ? <p className="mt-3 flex items-center gap-2 text-[13px] font-bold text-ok"><Icon name="users" className="size-4" />Rămâneți împreună</p>
              : <p className="mt-3 flex items-center gap-2 text-[13px] font-bold text-pink"><Icon name="heart" className="size-4" />Ai mai merge cu ei? Spune-ne</p>
          ) : (
            <div className="mt-4 flex items-stretch gap-4 rounded-xl bg-raised p-3">
              <div className="shrink-0 text-center">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Ne vedem la</span>
                <b className="block text-[28px] leading-tight tabular-nums">{fmtTime(crew.meet_time)}</b>
              </div>
              <div className="flex min-w-0 items-center gap-2 border-l border-line pl-4">
                <Icon name="pin" className="size-5 shrink-0" />
                <div className="min-w-0">
                  <b className="block text-[16px] leading-snug">{place}</b>
                  {near.length > 0 && <span className="block text-[13px] text-muted">{near.join(", ")}</span>}
                </div>
              </div>
            </div>
          )}
        </Link>
      </li>
    );
  };

  return (
    <Screen title="Squad-urile tale" back="/app/index.html#home"
      action={<Link href="/crews/lineup" className="btn"><Icon name="plus" className="size-4" />Caută alt squad</Link>}>
      {past.length > 0 && (
        <nav className="sticky top-0 z-10 -mx-4 mb-4 bg-black/95 px-4 py-2 lg:mx-0 lg:px-0">
          <div className="grid grid-cols-3 gap-1 rounded-full bg-card p-1 text-[13px] font-bold">
            {([["#urmatoare", "Următoare"], ["#trecute", "Trecute"], ["#unde", "Reîntâlniri"]] as const).map(([href, text]) => (
              <a key={href} href={href} className="flex min-h-10 items-center justify-center rounded-full px-1 text-center leading-tight text-muted transition hover:bg-pink hover:text-black">{text}</a>
            ))}
          </div>
        </nav>
      )}
      {crews.length > 0 && (
        <dl className="mb-4 grid grid-cols-3 gap-2 text-center">
          {stats.map(([n, text]) => (
            <div key={text} className="rounded-2xl bg-card px-2 py-3"><dt className="sr-only">{text}</dt><dd><b className="block text-2xl tabular-nums text-pink">{n}</b><span className="text-[11px] text-muted">{text}</span></dd></div>
          ))}
        </dl>
      )}
      <section id="urmatoare" className="scroll-mt-20">
        {hero && <Hero {...hero} place={label.get(hero.crew.meet_point_id) ?? ""} mates={w.crewMembers(hero.crew.id).filter(uid => uid !== me.id).map(uid => ({ id: uid, name: w.userById.get(uid)!.first_name }))} />}
        {suggested.length > 0 && <>
          <h2 className="section-title mt-0">{past.length ? "Niciun squad în perioada următoare" : "Începe cu unul din astea"}</h2>
          <p className="-mt-2 mb-3 text-[13px] text-muted">Seturile unde găsești cei mai mulți fani cu gustul tău.</p>
          <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0">
            {suggested.map(s => (
              <li key={s.id} className="flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-card">
                <Link href={`/crews/set/${s.id}`} className="relative block aspect-square bg-raised">
                  {s.artist.image_url ? <img src={s.artist.image_url} alt="" className="size-full object-cover" /> : <Avatar name={s.artist.name} size="size-full" className="rounded-none text-3xl" />}
                  <span className="absolute top-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-bold text-pink">{s.match}% potrivire</span>
                </Link>
                <div className="flex flex-1 flex-col gap-0.5 p-3">
                  <b className="truncate text-[14px]">{s.artist.name}</b>
                  <span className="meta">{fmtDay(s.day)} · {fmtTime(s.start_time)}</span>
                  {s.similar > 0 && <span className="text-xs text-sky">{fans(s.similar, "fan similar așteaptă", "fani similari așteaptă")}</span>}
                  <form action={requestCrew.bind(null, s.id)} className="mt-auto pt-2">
                    <SubmitButton pendingLabel="" className="flex min-h-10 w-full items-center justify-center rounded-full bg-pink text-xs font-bold text-black transition active:scale-95 disabled:opacity-60">Vreau squad</SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </>}
        {!hero && !waiting.length && !suggested.length && (
          <p className="card text-[13px] text-muted">Niciun squad în perioada următoare. Caută unul în lineup.</p>
        )}
        {laterCrews.length > 0 && <h2 className="section-title">Mai târziu</h2>}
        <ul className="stagger space-y-3">{laterCrews.map(crewCard)}</ul>
        <WaitForCrew setIds={waiting.map(s => s.id)} />
        {waiting.length > 0 && <h2 className="section-title">Căutăm squad la</h2>}
        <ul className="stagger space-y-3">
          {waiting.map(set => (
            <li key={set.id}>
              <Link href={`/crews/set/${set.id}`} className="flex items-center gap-3 rounded-2xl border-[1.5px] border-lilac/40 bg-card p-4 lift hover:border-lilac">
                <Avatar name={set.artist.name} image={set.artist.image_url} size="size-11" />
                <div className="min-w-0 flex-1"><b className="block truncate">{set.artist.name}</b><span className="meta">{fmtDay(set.day)} · {fmtTime(set.start_time)}</span></div>
                <StatusPill status="waiting" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && <>
        <section id="trecute" className="scroll-mt-20">
          <h2 className="section-title">Squad-uri trecute</h2>
          <ul className="stagger space-y-3">{past.slice(0, 3).map(crewCard)}</ul>
          {past.length > 3 && (
            <details className="mt-3">
              <summary className="btn-quiet cursor-pointer">Vezi toate ({past.length})</summary>
              <ul className="mt-3 space-y-3">{past.slice(3).map(crewCard)}</ul>
            </details>
          )}
        </section>

        <section id="unde" className="scroll-mt-20">
          <h2 className="section-title">Reîntâlniri</h2>
          <p className="-mt-2 mb-3 text-[13px] text-muted">Festivalurile la care merg squad-urile tale.</p>
          {!kept.length && (
            <div className="card text-center">
              <Icon name="heart" className="mx-auto size-8 text-pink" />
              <p className="mt-2 font-bold">Niciun squad nu a rămas împreună încă</p>
              <p className="mt-1 text-[13px] text-muted">Spune la squad-urile trecute dacă ai mai merge cu ei. Aici vezi unde mai merg.</p>
            </div>
          )}
          <ul className="stagger space-y-3">
            {going.map(g => (
              <li key={g.event} className="card flex flex-col gap-3">
                <span className="flex gap-3"><Icon name="ticket" className="size-5 shrink-0 text-pink" />
                  <span><b className="block text-[15px]">{g.event}</b><span className="text-[13px] text-muted">{g.n === 1 ? "1 fan" : `${g.n} fani`} din squad-urile tale ({g.from}) {g.n === 1 ? "are" : "au"} bilet.</span></span>
                </span>
                {g.have
                  ? <span className="text-[13px] text-ok">Ai și tu bilet. Ne vedem acolo!</span>
                  : <a href={`/app/index.html#event/${eventSlug(g.event)}`} className="btn"><Icon name="ticket" className="size-4" />Ia bilet și vino cu ei</a>}
              </li>
            ))}
            {/* Between festivals: NIBIRU's own small shows keep crews together. */}
            {kept.length > 0 && <li className="card flex gap-3">
              <Icon name="music" className="size-5 shrink-0 text-pink" />
              <span><b className="block text-[15px]">Center Stage și Beer Garden</b><span className="text-[13px] text-muted">Squad-urile care rămân împreună sunt invitate la show-urile mici NIBIRU dintre festivaluri.</span>
                <a href="/app/index.html#events" className="mt-1 block text-[13px] font-bold text-pink">Vezi show-urile</a></span>
            </li>}
          </ul>
        </section>
      </>}
      {forYou.length > 0 && (
        <section>
          <h2 className="section-title">Pentru gustul tău</h2>
          <ul className="stagger space-y-3">
            {forYou.map(e => (
              <li key={e.event} className="card flex flex-col gap-3">
                <span className="flex gap-3"><Icon name="music" className="size-5 shrink-0 text-pink" />
                  <span><b className="block text-[15px]">{e.event}</b>
                    <span className="block text-[13px] text-muted">Asculți {e.genre}: {e.artists.join(", ")}.</span>
                    {e.fans > 0 && <span className="block text-[13px] text-sky">{e.fans === 1 ? "1 fan" : `${e.fans} fani`} cu gustul tău {e.fans === 1 ? "are" : "au"} deja bilet.</span>}
                  </span>
                </span>
                <a href={`/app/index.html#event/${eventSlug(e.event)}`} className="btn-outline"><Icon name="ticket" className="size-4" />Vezi biletele</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav className="mt-6 grid grid-cols-2 gap-3">
        {([["/crews/artists", "music", "Schimbă artiștii"], ["/crews/profile", "user", "Schimbă profilul"]] as const).map(([href, icon, text]) => (
          <Link key={href} href={href} className="flex min-h-12 items-center justify-center gap-2.5 lift rounded-xl bg-card px-4 text-[15px] font-medium hover:bg-raised">
            <Icon name={icon} className="size-5 shrink-0 text-pink" />{text}
          </Link>
        ))}
      </nav>
    </Screen>
  );
}

// "în 2h 15m" until the meeting, in festival time (DEMO_NOW in the demo, like isPast).
function untilMeet(day: string, time: string) {
  const now = process.env.DEMO_NOW || new Date().toLocaleString("sv-SE", { timeZone: "Europe/Bucharest" }).slice(0, 16);
  const min = Math.round((Date.parse(`${day}T${time.slice(0, 5)}Z`) - Date.parse(`${now.replace(" ", "T")}Z`)) / 60_000);
  if (min <= 0) return "acum";
  if (min >= 48 * 60) return `în ${Math.floor(min / 1440)} zile`;
  return min >= 60 ? `în ${Math.floor(min / 60)}h ${min % 60}m` : `în ${min} min`;
}

// The next crew, big: who, when, where, with the artist's photo behind it.
function Hero({ set, crew, place, mates }: {
  set: { id: string; day: string; stage: string; artist: { name: string; image_url: string | null } };
  crew: { id: string; meet_time: string }; place: string; mates: { id: string; name: string }[];
}) {
  return (
    <div className="relative mb-2 overflow-hidden rounded-3xl bg-card">
      {set.artist.image_url && <img src={set.artist.image_url} alt="" className="absolute inset-0 size-full object-cover opacity-45" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/10" />
      <div className="relative flex flex-col gap-4 p-5 pt-16">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-pink">Următorul tău squad</span>
          <b className="block text-3xl leading-tight">{set.artist.name}</b>
          <span className="text-[13px] text-[#c8c8c8]">{fmtDay(set.day)} · {set.stage}</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <b className="block text-[28px] leading-none tabular-nums">{untilMeet(set.day, crew.meet_time)}</b>
            <span className="mt-1 flex items-center gap-1 text-[13px] text-[#c8c8c8]"><Icon name="pin" className="size-3.5 shrink-0" /><span className="truncate">{fmtTime(crew.meet_time)} · {place.split(", ")[0]}</span></span>
          </div>
          <span className="flex shrink-0">
            {mates.map(m => <Avatar key={m.id} name={m.name} image={userAvatar(m.id)} size="size-10" className="-ml-2.5 ring-2 ring-black first:ml-0" />)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link href={`/crews/set/${set.id}`} className="btn-outline">Vezi squad-ul</Link>
          <Link href={`/crews/chat/${crew.id}`} className="btn"><Icon name="chat" className="size-4" />Chat</Link>
        </div>
      </div>
    </div>
  );
}
