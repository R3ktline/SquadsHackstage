import Link from "next/link";
import { redirect } from "next/navigation";
import { eventsOf, genresByFan, getSets, isPast, getMe, loadWorld, type Me } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { beenTo } from "@/lib/matching";
import SwipeTabs from "./SwipeTabs";
import LeftOnboarding from "./LeftOnboarding";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, RuleList, StatusPill, buyUrl, fmtDay, fmtTime, ticketUrl, untilMeet, userAvatar } from "./ui";
import { Screen } from "./shell";
import TicketForm from "./TicketForm";
import WaitForCrew from "./set/[id]/WaitForCrew";

const nextStep = (me: Me) => (!me.agreed_conduct || !me.gender ? 3 : me.lineupPicks < 3 ? 4 : 5);
const STEP_URL = ["", "/crews", "/crews?pas=bilet", "/crews/profile", "/crews/artists", "/crews/lineup"];

const HOW = [
  ["ticket", "Te conectezi cu biletul", "Doar deținătorii de bilet, 18+."],
  ["music", "Alegi ce asculți și seturile", "Spui la ce concerte vrei squad."],
  ["users", "Primești squad-ul în câteva secunde", "3–5 fani cu gusturi apropiate, un loc de întâlnire public și un chat de grup."],
] as const;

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
  const [me, brand] = await Promise.all([getMe(), getBrand()]);
  if (!me?.verified) {
    // How it works, then the rules (both step 1); accepting the rules opens the login with the ticket.
    const { pas, cont } = await searchParams;
    // The demo presets "account without a ticket" and "no account, ticket code" keep their flag through the steps,
    // so the ticket form comes pre-filled.
    const demo = ({ "fara-bilet": { first_name: "Andrei", email: "andrei@example.com" }, cod: { first_name: "Alex", email: "alex@example.com" } } as Record<string, { first_name: string; email: string }>)[cont as string];
    const q = demo ? `&cont=${cont}` : "";
    if (pas === "bilet") {
      // shortcut: demo only, always fills in the app's first free typed code (NIB-1001 / SQD-1001 up) so nobody types; drop with the real ticketing system.
      const free = (await supabaseAdmin().from("tickets").select("code").like("code", `${brand.sample.slice(0, 6)}%`).is("used_by", null).order("code").limit(1).maybeSingle()).data?.code;
      return (
        <Screen step={2} title="Conectează-te cu biletul" back={`/crews?pas=reguli${q}`}>
          <TicketForm initial={free ? { ...(demo ?? { first_name: "Andrei", email: "andrei@example.com" }), code: free } : undefined} codes={brand.codes} sample={brand.sample} />
        </Screen>
      );
    }
    if (pas === "reguli") {
      return (
        <Screen step={1} title="Regulile squad-urilor" back={demo ? `/crews?cont=${cont}` : "/crews"}
          action={<Link href={`/crews?pas=bilet${q}`} className="btn"><Icon name="check" className="size-4" />Accept regulile, continuă</Link>}>
          <RuleList />
        </Screen>
      );
    }
    return (
      <Screen step={1} title="Găsește-ți squad-ul" back={brand.home}
        action={<Link href={`/crews?pas=reguli${q}`} className="btn">Continuă<Icon name="arrow" className="size-4" /></Link>}>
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
        {/* Standalone, tickets come from each event's organizer: nothing to buy here. */}
        {brand.hosted && <div className="mt-6"><BuyTicket {...(cont === "fara-bilet" && { text: "Contul tău NIBIRU nu are bilet la festival. Cumpără unul din aplicație sau intră cu codul de pe bilet." })} /></div>}
      </Screen>
    );
  }

  if (!me.adult) {
    return (
      <Screen step={1} title="Squad-urile sunt doar pentru 18+" back={brand.home}
        action={<Link href="/crews/lineup" className="btn">Vezi lineup-ul</Link>}>
        <p className="msg-bad">Biletul tău arată că ai sub 18 ani. Poți vedea lineup-ul, dar nu poți intra într-un squad.</p>
      </Screen>
    );
  }

  const step = nextStep(me);
  // Not set up yet: straight back to the step where they left off (the Crew tab and the app card both land here).
  if (step < 5) redirect(STEP_URL[step]);

  // Set up: the hub with every crew and request.
  const [w, sets, { data: mps }] = await Promise.all([
    loadWorld(),
    getSets(),
    supabaseAdmin().from("meet_points").select("id, label"),
  ]);
  const setById = new Map(sets.map(s => [s.id, { ...s, artist: s.artists as unknown as { name: string; image_url: string | null; event: string | null } }]));
  const label = new Map((mps ?? []).map(m => [m.id, m.label]));
  // Only this app's sets: a fan who also used the other app keeps those crews there.
  const crews = w.members.filter(m => m.user_id === me.id && setById.has(m.set_id)).map(m => ({ set: setById.get(m.set_id)!, crew: w.crews.find(c => c.id === m.crew_id)! }))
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
  const going = [...byEvent].map(([event, g]) => ({ event, n: g.fans.size, from: [...g.from].join(", "), have: mine.has(event) })).sort((a, b) => Number(a.have) - Number(b.have) || b.n - a.n);
  const reunions = going.length > 0 || kept.length > 0;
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
  const waiting = w.attendance.filter(a => a.user_id === me.id && !placed.has(a.set_id) && setById.has(a.set_id)).map(a => setById.get(a.set_id)!);
  const [hero, ...laterCrews] = upcoming;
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
  // Other NIBIRU events for your taste: last in Următoare, after the reunions.
  const forYouSection = brand.hosted && forYou.length > 0 && (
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
            <a href={ticketUrl(e.event)} className="btn-outline"><Icon name="ticket" className="size-4" />Vezi biletele</a>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <Screen title="Squad-urile tale"
      // Your mascot, top right: your profile (and from there, your artists), like the avatar in most apps.
      headerExtra={
        <Link href="/crews/profile" aria-label="Profilul tău" className="shrink-0 rounded-full transition hover:scale-105 active:scale-95">
          <Avatar name={me.first_name} image={userAvatar(me.id)} size="size-10" className="ring-2 ring-pink" />
        </Link>
      }
      action={(hero || waiting.length > 0) && <Link href="/crews/lineup" className="btn"><Icon name="plus" className="size-4" />Caută alt squad</Link>}>
      <LeftOnboarding userId={me.id} />
      <SwipeTabs tabs={["Următoare", "Trecute"]}>
      <section id="urmatoare">
        {hero && <Hero {...hero} place={label.get(hero.crew.meet_point_id) ?? ""} mates={w.crewMembers(hero.crew.id).filter(uid => uid !== me.id).map(uid => ({ id: uid, name: w.userById.get(uid)!.first_name }))} />}
        {/* Nothing coming up but reunions: one line, so "După festival" (brand.after) shows right away. */}
        {!hero && !waiting.length && reunions && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4">
            <span className="text-[13px] text-muted">Niciun squad în perioada următoare.</span>
            <Link href="/crews/lineup" className="btn w-auto shrink-0 px-4"><Icon name="plus" className="size-4" />Caută squad</Link>
          </div>
        )}
        {/* Nothing coming up: one big way into the lineup (the lineup itself shows what matches you). */}
        {!hero && !waiting.length && !reunions && (
          // Centred in the free space; no card or hover lift, so nothing pokes out of the swipe panel's edges.
          <div className="flex min-h-[calc(100dvh-20rem)] flex-col items-center justify-center px-6 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-pink/15 text-pink shadow-[0_0_60px_-10px_#ff93d9aa]"><Icon name="users" className="size-9" /></span>
            <b className="mt-5 text-xl">{past.length ? "Niciun squad în perioada următoare" : "Încă nu ai niciun squad"}</b>
            <span className="mt-1.5 max-w-64 text-[13px] text-muted">Alege un set din lineup. Te alocăm într-un squad în câteva secunde.</span>
            <Link href="/crews/lineup" className="btn mt-6 w-auto px-8"><Icon name="plus" className="size-4" />Caută squad</Link>
          </div>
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

        {/* Reunions: the festivals your kept squads go to next. */}
        {reunions && <>
          <h2 className="section-title">{brand.after}</h2>
          <ul className="stagger space-y-3">
            {going.map(g => (
              <li key={g.event} className="card flex flex-col gap-3">
                <span className="flex gap-3"><Icon name="ticket" className="size-5 shrink-0 text-pink" />
                  <span><b className="block text-[15px]">{g.event}</b><span className="text-[13px] text-muted">{g.n === 1 ? "1 fan" : `${g.n} fani`} din squad-urile tale ({g.from}) {g.n === 1 ? "are" : "au"} bilet.</span></span>
                </span>
                {g.have
                  ? <span className="text-[13px] text-ok">Ai și tu bilet. Ne vedem acolo!</span>
                  : <a href={buyUrl(brand.hosted, g.event)} className="btn"><Icon name="ticket" className="size-4" />Ia bilet și vino cu ei</a>}
              </li>
            ))}
            {/* Between festivals: NIBIRU's own small shows keep crews together. */}
            {kept.length > 0 && brand.hosted && <li className="card flex gap-3">
              <Icon name="music" className="size-5 shrink-0 text-pink" />
              <span><b className="block text-[15px]">Center Stage și Beer Garden</b><span className="text-[13px] text-muted">Squad-urile care rămân împreună sunt invitate la show-urile mici NIBIRU dintre festivaluri.</span>
                <a href="/app/index.html#events" className="mt-1 block text-[13px] font-bold text-pink">Vezi show-urile</a></span>
            </li>}
            {/* Standalone: no host events to send them to; the kept crew's chat stays open for the next one. */}
            {kept.length > 0 && !brand.hosted && <li className="card flex gap-3">
              <Icon name="chat" className="size-5 shrink-0 text-pink" />
              <span><b className="block text-[15px]">Rămâneți împreună</b><span className="text-[13px] text-muted">Chatul squad-urilor păstrate rămâne deschis: stabiliți acolo următoarea petrecere.</span></span>
            </li>}
          </ul>
        </>}
        {forYouSection}
      </section>

        {past.length > 0 && <section id="trecute">
          {!kept.length && (
            <div className="card mb-4 text-center">
              <Icon name="heart" className="mx-auto size-8 text-pink" />
              <p className="mt-2 font-bold">Niciun squad nu a rămas împreună încă</p>
              <p className="mt-1 text-[13px] text-muted">Spune la squad-urile de mai jos dacă ai mai merge cu ei. Cele care rămân apar la „{brand.after}”.</p>
            </div>
          )}
          <h2 className="section-title mt-0">Squad-uri trecute</h2>
          <ul className="stagger space-y-3">{past.slice(0, 3).map(crewCard)}</ul>
          {past.length > 3 && (
            <details className="mt-3">
              <summary className="btn-quiet cursor-pointer">Vezi toate ({past.length})</summary>
              <ul className="mt-3 space-y-3">{past.slice(3).map(crewCard)}</ul>
            </details>
          )}
        </section>}
      </SwipeTabs>
    </Screen>
  );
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
