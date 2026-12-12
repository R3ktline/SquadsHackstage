import Link from "next/link";
import { getMe, loadWorld, type Me } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Icon, RuleList, Screen, StatusPill, STEPS, fans, fmtDay, fmtTime } from "./ui";
import TicketForm from "./TicketForm";
import WaitForCrew from "./set/[id]/WaitForCrew";

const nextStep = (me: Me) => (!me.agreed_conduct || !me.gender ? 3 : me.picks.length < 3 ? 4 : 5);
const STEP_URL = ["", "/crews", "/crews?pas=bilet", "/crews/profile", "/crews/artists", "/crews/lineup"];

const HOW = [
  ["ticket", "Te conectezi cu biletul", "Doar deținătorii de bilet, 18+."],
  ["music", "Alegi ce asculți și seturile", "Spui la ce concerte vrei crew."],
  ["users", "Primești crew-ul în câteva secunde", "3–5 fani cu gusturi apropiate, un loc de întâlnire public și un chat de grup."],
] as const;

export default async function CrewsHome({ searchParams }: PageProps<"/crews">) {
  const me = await getMe();
  if (!me?.verified) {
    // Rules and how it works come first; accepting them opens the login with the ticket.
    if ((await searchParams).pas === "bilet") {
      return (
        <Screen step={2} title="Conectează-te cu biletul" back="/crews"
>
          <TicketForm />
          <a href="/app/index.html#events" className="btn-quiet mt-1 px-0">N-ai bilet? Cumpără unul din aplicație</a>
        </Screen>
      );
    }
    return (
      <Screen step={1} title="Găsește-ți crew-ul" back="/app/index.html#home"
        subtitle="Vii singur la festival? Te punem într-un grup mic de fani care ascultă aceeași muzică."
        action={<Link href="/crews?pas=bilet" className="btn"><Icon name="check" className="size-4" />Accept regulile, continuă</Link>}
        actionHint="Urmează: te conectezi cu biletul.">
        {(await searchParams).cont === "fara-bilet" && (
          <p className="msg-info mb-5">Contul tău NIBIRU nu are bilet la festival. Intră cu codul de pe bilet sau cumpără unul.</p>
        )}
        <h2 className="section-title mt-0">Cum funcționează</h2>
        <ol className="space-y-3">
          {HOW.map(([icon, title, text], i) => (
            <li key={title} className="flex gap-3.5 animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-card text-pink">
                <Icon name={icon} />
                <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-pink text-[11px] font-bold text-black">{i + 1}</span>
              </span>
              <span className="pt-0.5"><b className="block text-[15px]">{title}</b><span className="text-[13px] text-muted">{text}</span></span>
            </li>
          ))}
        </ol>
        <h2 className="section-title">Regulile crew-urilor</h2>
        <RuleList />
      </Screen>
    );
  }

  if (!me.adult) {
    return (
      <Screen step={1} title="Crew-urile sunt doar pentru 18+" back="/app/index.html#home"
        action={<Link href="/crews/lineup" className="btn">Vezi lineup-ul</Link>}>
        <p className="msg-bad">Biletul tău arată că ai sub 18 ani. Poți vedea lineup-ul, dar nu poți intra într-un crew.</p>
      </Screen>
    );
  }

  const step = nextStep(me);
  if (step < 5) {
    return (
      <Screen step={2} title={`Salut, ${me.first_name}!`} back="/app/index.html#home"
        action={<Link href={STEP_URL[step]} className="btn">Continuă: {STEPS[step - 1].name}</Link>}
        actionHint={STEPS[step - 1].what}>
        <p className="inline-flex animate-pop items-center gap-2 rounded-full bg-ok-bg px-4 py-2 text-sm font-bold text-ok">
          <Icon name="check" className="size-4" /> Bilet verificat, 18+
        </p>
        <p className="mt-4 text-sm text-muted">Mai ai {fans(5 - step, "pas", "pași")} până la lineup.</p>
      </Screen>
    );
  }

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
  const waiting = w.attendance.filter(a => a.user_id === me.id && !placed.has(a.set_id)).map(a => setById.get(a.set_id)!);

  return (
    <Screen title="Crew-urile tale" back="/app/index.html#home" subtitle={`Salut, ${me.first_name}! Aici vezi tot ce ai cerut.`}
      action={<Link href="/crews/lineup" className="btn"><Icon name="plus" className="size-4" />Cere crew la alt set</Link>}>
      {!crews.length && !waiting.length && (
        <div className="card text-center">
          <Icon name="users" className="mx-auto size-8 text-pink" />
          <p className="mt-2 font-bold">Încă nu ai cerut niciun crew</p>
          <p className="mt-1 text-[13px] text-muted">Alege un set din lineup. Te alocăm într-un crew în câteva secunde.</p>
        </div>
      )}
      {crews.length > 0 && <h2 className="section-title mt-0">Ai crew la</h2>}
      <ul className="space-y-3">
        {crews.map(({ set, crew }) => (
          <li key={crew.id}>
            <Link href={`/crews/set/${set.id}`} className="block rounded-2xl border-[1.5px] border-ok/40 bg-card p-4 transition hover:border-ok active:scale-[.99]">
              <div className="flex items-center gap-3">
                <Avatar name={set.artist.name} image={set.artist.image_url} size="size-11" />
                <div className="min-w-0 flex-1"><b className="block truncate">{set.artist.name}</b><span className="text-xs text-muted">{fmtDay(set.day)}, {fmtTime(set.start_time)}</span></div>
                <StatusPill status="crew" />
              </div>
              <p className="mt-3 flex items-start gap-2 text-[13px] text-sky"><Icon name="pin" className="mt-0.5 size-4" />Întâlnire la {fmtTime(crew.meet_time)}: {label.get(crew.meet_point_id)}</p>
            </Link>
          </li>
        ))}
      </ul>
      <WaitForCrew setIds={waiting.map(s => s.id)} />
      {waiting.length > 0 && <h2 className="section-title">Căutăm crew la</h2>}
      <ul className="space-y-3">
        {waiting.map(set => (
          <li key={set.id}>
            <Link href={`/crews/set/${set.id}`} className="flex items-center gap-3 rounded-2xl border-[1.5px] border-lilac/40 bg-card p-4 transition hover:border-lilac active:scale-[.99]">
              <Avatar name={set.artist.name} image={set.artist.image_url} size="size-11" />
              <div className="min-w-0 flex-1"><b className="block truncate">{set.artist.name}</b><span className="text-xs text-muted">{fmtDay(set.day)}, {fmtTime(set.start_time)}</span></div>
              <StatusPill status="waiting" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 flex flex-wrap gap-x-4 text-sm">
        <Link href="/crews/artists" className="btn-quiet px-0">Schimbă artiștii</Link>
        <Link href="/crews/profile" className="btn-quiet px-0">Schimbă profilul</Link>
      </p>
    </Screen>
  );
}
