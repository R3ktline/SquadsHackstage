// Shared structure of the Crews screens, styled like the NIBIRU app. No hooks here: used by server and client files.
import Link from "next/link";
import BackButton from "./BackButton";

const paths = {
  back: "m15 6-6 6 6 6",
  // A plain door (no arrow, so it doesn't read as a second back button next to the header's back arrow).
  leave: "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18M14.5 12.5v-1",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "m5 12 5 5 9-10",
  pin: "M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  flag: "M5 21V4h12l-2 4 2 4H5",
  send: "M4 12 20 4l-6 16-3-7z",
  users: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6",
  home: "M4 10.5 12 4l8 6.5V20H4z",
  ticket: "M4 5h16v4a3 3 0 0 0 0 6v4H4v-4a3 3 0 0 0 0-6z",
  cal: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 3v4M16 3v4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  chat: "M4 5h16v11H9l-5 4z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z",
  music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  plus: "M12 5v14M5 12h14",
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z",
  x: "M6 6l12 12M18 6 6 18",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-3.5-3.5",
  // Drawn for the "Despre tine" cards, same 24px grid and 2px stroke as the rest.
  woman: "M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M7 21l2.5-8h5L17 21z",
  man: "M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8 21v-6a4 4 0 0 1 8 0v6",
  girls: "M8 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M16 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M4 20l2-7h4l2 7zM12 20l2-7h4l2 7z",
  sofa: "M4 12V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2zM5 18v2M19 18v2",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  sprout: "M12 21v-9M12 12c0-4-3-7-7-7 0 4 3 7 7 7M12 10c0-3 2.5-6 7-6 0 4-3 6-7 6",
  headphones: "M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  flame: "M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z",
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

// The onboarding is a real sequence, so it is numbered. Each step says what it asks for.
export const STEPS = [
  { name: "Reguli", what: "Cum funcționează și regulile de urmat, pentru siguranța tuturor." },
  { name: "Bilet", what: "Te conectezi cu biletul; vârsta (18+) o luăm de pe el." },
  { name: "Despre tine", what: "Gen, stil de petrecere și cât de fan ești." },
  { name: "Artiști", what: "Cel puțin 3 artiști pe care îi asculți." },
  { name: "Lineup", what: "Alegi la ce seturi vrei squad." },
  { name: "Squad", what: "Te alocăm într-un grup de 3–5 fani, cu loc de întâlnire." },
  { name: "Chat", what: "Vă salutați și vă vedeți la punctul de întâlnire." },
];

// The code of conduct, shown in full before anyone can be matched.
const RULES = [
  ["users", "Respect pentru toți membrii squad-ului, indiferent de gusturi."],
  ["pin", "Ne întâlnim doar la punctele publice de întâlnire din festival."],
  ["chat", "Totul rămâne în grup: nu există mesaje private."],
  ["shield", "Zero toleranță pentru hărțuire, amenințări sau discriminare."],
  ["flag", "Raportezi orice problemă: ajunge direct la echipa de securitate."],
] as const;

// How big a fan you are (users.fan_level 1–5): shown when you choose it and next to crew members.
export const FAN_LEVELS = [
  ["sprout", "Curios", "Ascult din când în când"],
  ["headphones", "Ascultător", "Am câteva piese preferate"],
  ["music", "Fan", "Le știu albumele"],
  ["heart", "Fan devotat", "Am mai fost la concertele lor"],
  ["flame", "Super fan", "Știu toate versurile"],
] as const;

export function RuleList({ compact = false }: { compact?: boolean }) {
  return (
    <ul className="divide-y divide-line">
      {RULES.map(([icon, r]) => (
        <li key={r} className={`flex items-start gap-3.5 leading-snug ${compact ? "py-2.5 text-[14px]" : "py-3.5 text-[15px]"}`}>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-pink"><Icon name={icon} className="size-[18px]" /></span>
          <span className="pt-1.5">{r}</span>
        </li>
      ))}
    </ul>
  );
}

function ProgressBar({ step }: { step: number }) {
  return (
    <div className="pt-3 lg:hidden" aria-label={`Pasul ${step} din ${STEPS.length}: ${STEPS[step - 1].name}`}>
      <div className="flex gap-1">
        {STEPS.map((s, i) => (
          <span key={s.name} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i < step ? "bg-pink" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}

function Rail({ step, aside }: { step?: number; aside?: React.ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-8 py-10 lg:flex">
      <a href="/app/index.html#home" className="flex items-center gap-3">
        <img src="/app/assets/logo.png" alt="" className="size-9" />
        <span className="text-lg font-bold">NIBIRU Squad</span>
      </a>
      {step && (
        <ol className="space-y-1">
          {STEPS.map((s, i) => {
            const n = i + 1, state = n < step ? "done" : n === step ? "now" : "later";
            return (
              <li key={s.name} className={`flex gap-3 rounded-2xl p-2.5 ${state === "now" ? "bg-card" : ""}`} aria-current={state === "now" ? "step" : undefined}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${state === "done" ? "bg-pink/20 text-pink" : state === "now" ? "bg-pink text-black" : "border border-line text-muted"}`}>
                  {state === "done" ? <Icon name="check" className="size-3.5" /> : n}
                </span>
                <span className="pt-1">
                  <span className={`block text-sm font-medium ${state === "later" ? "text-muted" : ""}`}>{s.name}</span>
                  {state === "now" && <span className="mt-1 block text-xs leading-snug text-muted">{s.what}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {aside}
      <a href="/app/index.html#home" className="btn-quiet mt-auto self-start"><Icon name="back" className="size-4" />Înapoi în aplicația NIBIRU</a>
    </aside>
  );
}

// One screen: progress, title, content and one primary action fixed at the bottom.
export function Screen({ step, title, back, backFixed, action, aside, headerExtra, stickyHeader, children }: {
  step?: number; title: string; back?: string; backFixed?: boolean; stickyHeader?: boolean;
  action?: React.ReactNode; aside?: React.ReactNode; headerExtra?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[260px_minmax(0,600px)] lg:justify-center lg:gap-14">
      <Rail step={step} aside={aside} />
      <div className="flex min-h-dvh flex-col pb-20 lg:pb-8">
        {step && <ProgressBar step={step} />}
        {/* stickyHeader (the chat): back, title and report stay on screen while you scroll through the messages. */}
        <header className={stickyHeader ? "sticky top-0 z-20 -mx-4 bg-black/95 px-4 pt-4 pb-3 backdrop-blur lg:mx-0 lg:px-0 lg:pt-10" : back ? "pt-4 pb-5 lg:pt-10" : "pt-2 pb-1 lg:pt-10"}>
          <div className={`flex items-center gap-3 ${back ? "min-h-11" : ""}`}>
            {back && <BackButton href={back} fixed={backFixed} className="grid size-10 shrink-0 place-items-center rounded-full bg-pink text-black transition hover:-translate-x-0.5 hover:scale-110 active:scale-90">
              <Icon name="back" />
            </BackButton>}
            <h1 className="animate-rise min-w-0 flex-1 text-[22px] leading-tight font-bold lg:text-[28px]">{title}</h1>
            {headerExtra}
          </div>
        </header>
        {/* A child marked data-fill (the chat) stretches to the bottom, so its input sits right above the bottom bar. */}
        <main className="stagger flex-1 has-[>[data-fill]]:flex has-[>[data-fill]]:flex-col">{children}</main>
        {action && <ActionBar>{action}</ActionBar>}
      </div>
    </div>
  );
}

// The screen's main action, fixed above the bottom bar; the hint says what happens when you press it.
export function ActionBar({ hint, children }: { hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 bg-linear-to-b from-transparent via-black/95 to-black px-4 pt-6 pb-3 lg:bottom-0 lg:mx-0 lg:px-0">
      {hint && <p className="mb-2 text-center text-xs text-muted">{hint}</p>}
      <div className="space-y-2">{children}</div>
    </div>
  );
}

// Stable "random" mascot per user: same user, same face everywhere.
export const userAvatar = (id: string) => `/avatars/${[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 10 + 1}.webp`;

export function Avatar({ name, image, size = "size-12", className = "" }: { name: string; image?: string | null; size?: string; className?: string }) {
  if (image) return <img src={image} alt="" className={`${size} shrink-0 rounded-full object-cover transition duration-300 hover:scale-110 hover:-rotate-6 ${className}`} />;
  const initials = name.replace(/\(.*\)/, "").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2);
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_35%,#c69bd0,#e5a3dc_60%,#d78fd0)] text-sm font-bold text-[#3a2440] ${className}`}>
      {initials}
    </span>
  );
}

// Crew states keep the same colour everywhere: lilac while searching, green once you're in.
export function StatusPill({ status }: { status: "crew" | "waiting" }) {
  return status === "crew" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-1 text-xs font-bold text-ok"><Icon name="users" className="size-3.5" />Ai squad</span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac/15 px-2.5 py-1 text-xs font-bold text-lilac"><span className="size-1.5 animate-pulse rounded-full bg-lilac" />Căutăm</span>
  );
}

// The NIBIRU app's bottom bar on phones and tablets, with the Crew tab active; the other tabs go back to the app.
export function BottomNav() {
  const tabs = [["ticket", "#events", "Evenimente"], ["pin", "#map", "Hartă"], ["cal", "#calendar", "Program"], ["user", "#profile", "Profil"]] as const;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#222] bg-black pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-16 max-w-[600px] items-center justify-around px-2">
        <a href="/app/index.html#home" className="grid size-11 place-items-center transition hover:-translate-y-0.5 hover:text-pink active:scale-90" aria-label="Acasă"><Icon name="home" /></a>
        <Link href="/crews" className="flex h-10 items-center gap-2.5 rounded-full bg-pink px-5 text-black transition hover:scale-105 active:scale-95" aria-current="page">
          <Icon name="users" /> <span className="text-xs font-bold">SQUAD</span>
        </Link>
        {tabs.map(([icon, hash, label]) => (
          <a key={hash} href={`/app/index.html${hash}`} className="grid size-11 place-items-center transition hover:-translate-y-0.5 hover:text-pink active:scale-90" aria-label={label}>
            <Icon name={icon} />
          </a>
        ))}
      </div>
    </nav>
  );
}

export const fmtDay = (day: string) => {
  const d = new Date(`${day}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" });
  return d[0].toUpperCase() + d.slice(1);
};
// The NIBIRU app's ticket page for an event ("K-Pop Days 2027" -> #event/k-pop-days); same slug rule as public/app/index.html.
export const ticketUrl = (event: string) =>
  `/app/index.html#event/${event.toLowerCase().replace(/ 20\d\d$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
// Search text: lowercase, no diacritics, so "sambata" finds "Sâmbătă".
export const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// "1 fan", "11 fani"
export const fans = (n: number, one = "fan", many = "fani") => `${n} ${n === 1 ? one : many}`;
export const fmtTime = (t: string) => t.slice(0, 5);

// "în 2h 15m" until the meeting, in festival time (DEMO_NOW in the demo, like isPast). Server only (reads env).
export function untilMeet(day: string, time: string) {
  const now = process.env.DEMO_NOW || new Date().toLocaleString("sv-SE", { timeZone: "Europe/Bucharest" }).slice(0, 16);
  const min = Math.round((Date.parse(`${day}T${time.slice(0, 5)}Z`) - Date.parse(`${now.replace(" ", "T")}Z`)) / 60_000);
  if (min <= 0) return "acum";
  if (min >= 48 * 60) return `în ${Math.floor(min / 1440)} zile`;
  return min >= 60 ? `în ${Math.floor(min / 60)}h ${min % 60}m` : `în ${min} min`;
}

// Top of a profile (yours or a squad mate's): mascot, name, age range and "type" (party style + fan level).
export function ProfileHead({ id, name, age, party, fanLevel }: { id: string; name: string; age: string; party: string; fanLevel: number }) {
  const [fanIcon, fanLabel] = FAN_LEVELS[fanLevel - 1] ?? FAN_LEVELS[2];
  return (
    <div className="flex flex-col items-center text-center">
      <Avatar name={name} image={userAvatar(id)} size="size-24" className="ring-4 ring-pink shadow-[0_0_50px_-8px_#ff93d9aa]" />
      <b className="mt-4 text-[26px] leading-none">{name}</b>
      <span className="meta mt-2">{age} ani</span>
      <span className="mt-3 flex flex-wrap justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pink px-3 py-1 text-[13px] font-bold text-black">
          <Icon name={party === "activ" ? "bolt" : "sofa"} className="size-4" />{party === "activ" ? "Activ" : "Chill"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-[13px] font-bold">
          <Icon name={fanIcon} className="size-4 text-pink" />{fanLabel}
        </span>
      </span>
    </div>
  );
}

// Venue photos from the NIBIRU app's "Locațiile Nibiru", by stage name.
export const STAGE_PHOTO: Record<string, string> = {
  "Nibiru Arena": "/app/assets/arena.jpg", "Promenada Nibiru": "/app/assets/promenada.jpg", "Berăria Nibiru": "/app/assets/beraria.jpg",
};

export function FormError({ state }: { state?: { error?: string } }) {
  return state?.error ? <p role="alert" className="msg-bad mt-3 animate-rise">{state.error}</p> : null;
}
