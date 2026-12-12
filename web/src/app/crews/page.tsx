import Link from "next/link";
import { redirect } from "next/navigation";
import { eventsOf, getMe, loadWorld, type Me } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, RuleList, Screen, StatusPill, fmtDay, fmtTime } from "./ui";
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
    supabaseAdmin().from("sets").select("id, stage, day, start_time, artists(name, image_url)"),
    supabaseAdmin().from("meet_points").select("id, label"),
  ]);
  const setById = new Map((sets ?? []).map(s => [s.id, { ...s, artist: s.artists as unknown as { name: string; image_url: string | null } }]));
  const label = new Map((mps ?? []).map(m => [m.id, m.label]));
  const crews = w.members.filter(m => m.user_id === me.id).map(m => ({ set: setById.get(m.set_id)!, crew: w.crews.find(c => c.id === m.crew_id)! }))
    .sort((a, b) => (a.set.day + a.set.start_time).localeCompare(b.set.day + b.set.start_time));
  const placed = new Set(crews.map(c => c.set.id));
  // Crews that stayed together after the festival, and the other NIBIRU events their members hold tickets for.
  // Counts only, never who: "2 din squad au bilet la Galaxia Festival 2027".
  const kept = crews.filter(c => c.crew.permanent);
  const mates = [...new Set(kept.flatMap(c => w.crewMembers(c.crew.id)))];
  const tickets = mates.length ? await eventsOf(mates) : new Map<string, Set<string>>();
  const mine = tickets.get(me.id) ?? new Set<string>();
  const going = kept.flatMap(({ set, crew }) => {
    const per = new Map<string, number>();
    for (const uid of w.crewMembers(crew.id)) if (uid !== me.id) for (const e of tickets.get(uid) ?? []) per.set(e, (per.get(e) ?? 0) + 1);
    return [...per].map(([event, n]) => ({ key: `${crew.id}:${event}`, artist: set.artist.name, event, n, have: mine.has(event) }));
  });
  const waiting = w.attendance.filter(a => a.user_id === me.id && !placed.has(a.set_id)).map(a => setById.get(a.set_id)!);

  return (
    <Screen title="Squad-urile tale" back="/app/index.html#home"
      action={<Link href="/crews/lineup" className="btn"><Icon name="plus" className="size-4" />Caută alt squad</Link>}>
      {!crews.length && !waiting.length && (
        <div className="card text-center">
          <Icon name="users" className="mx-auto size-8 text-pink" />
          <p className="mt-2 font-bold">Încă nu ai cerut niciun squad</p>
          <p className="mt-1 text-[13px] text-muted">Alege un set din lineup. Te alocăm într-un squad în câteva secunde.</p>
        </div>
      )}
      <ul className="stagger space-y-3">
        {crews.map(({ set, crew }) => (
          <li key={crew.id}>
            <Link href={`/crews/set/${set.id}`} className="lift block rounded-2xl bg-card p-4">
              <div className="flex items-center gap-3">
                <Avatar name={set.artist.name} image={set.artist.image_url} size="size-11" />
                <div className="min-w-0 flex-1"><b className="block truncate">{set.artist.name}</b><span className="meta">{fmtDay(set.day)} · {fmtTime(set.start_time)}</span></div>
              </div>
              {(() => {
                const [place, ...near] = (label.get(crew.meet_point_id) ?? "").split(", ");
                return (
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
                );
              })()}
            </Link>
          </li>
        ))}
      </ul>
      {kept.length > 0 && (
        <>
          <h2 className="section-title">Squad-ul tău merge la…</h2>
          <ul className="stagger space-y-3">
            {going.map(g => (
              <li key={g.key} className="card flex flex-col gap-3">
                <span className="flex gap-3"><Icon name="ticket" className="size-5 shrink-0 text-pink" />
                  <span><b className="block text-[15px]">{g.event}</b><span className="text-[13px] text-muted">{g.n === 1 ? "1 din squad-ul" : `${g.n} din squad-ul`} de la {g.artist} {g.n === 1 ? "are" : "au"} bilet.</span></span>
                </span>
                {g.have
                  ? <span className="text-[13px] text-ok">Ai și tu bilet. Ne vedem acolo!</span>
                  : <a href="/app/index.html#events" className="btn-outline">Ia bilet și vino cu ei</a>}
              </li>
            ))}
            {/* Between festivals: NIBIRU's own small shows keep crews together. */}
            <li className="card flex gap-3">
              <Icon name="music" className="size-5 shrink-0 text-pink" />
              <span><b className="block text-[15px]">Center Stage și Beer Garden</b><span className="text-[13px] text-muted">Squad-urile care rămân împreună sunt invitate la show-urile mici NIBIRU dintre festivaluri.</span>
                <a href="/app/index.html#events" className="mt-1 block text-[13px] font-bold text-pink">Vezi show-urile</a></span>
            </li>
          </ul>
        </>
      )}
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
