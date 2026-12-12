// Shared bits of the Crews screens, styled like the NIBIRU app.
import Link from "next/link";

const paths = {
  back: "m15 6-6 6 6 6",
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
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

export function Header({ title, back, step, children }: { title: string; back: string; step?: string; children?: React.ReactNode }) {
  return (
    <header className="pt-4">
      <div className="flex min-h-11 items-center gap-3">
        <Link href={back} aria-label="Înapoi" className="grid size-10 shrink-0 place-items-center rounded-full bg-pink text-black">
          <Icon name="back" />
        </Link>
        <h1 className="min-w-0 flex-1 text-xl font-bold">{title}</h1>
        {children}
      </div>
      {step && <p className="mt-1 mb-5 text-xs text-muted">{step}</p>}
    </header>
  );
}

export const STEPS = 7;
export const step = (n: number, label: string) => `Pasul ${n} din ${STEPS} · ${label}`;

export function Avatar({ name, image, size = "size-12" }: { name: string; image?: string | null; size?: string }) {
  if (image) return <img src={image} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  const initials = name.replace(/\(.*\)/, "").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2);
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_35%,#c69bd0,#e5a3dc_60%,#d78fd0)] text-sm font-bold text-[#3a2440]`}>
      {initials}
    </span>
  );
}

// The NIBIRU app's bottom bar: Crews lives under Acasă; other tabs go back to the app.
export function BottomNav() {
  const tabs = [["ticket", "#events"], ["pin", "#map"], ["cal", "#calendar"], ["user", "#profile"]] as const;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-[#222] bg-black pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex h-16 max-w-[430px] items-center justify-around px-2">
        <a href="/app/index.html#home" className="flex h-10 items-center gap-3 rounded-full bg-pink px-5 text-black">
          <Icon name="home" /> <span className="text-xs font-bold uppercase">Acasă</span>
        </a>
        {tabs.map(([icon, hash]) => (
          <a key={hash} href={`/app/index.html${hash}`} className="grid size-11 place-items-center" aria-label={hash.slice(1)}>
            <Icon name={icon} />
          </a>
        ))}
      </div>
    </nav>
  );
}

export const fmtDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "short" });
export const fmtTime = (t: string) => t.slice(0, 5);

export function FormError({ state }: { state?: { error?: string } }) {
  return state?.error ? <p role="alert" className="msg-bad mt-4">{state.error}</p> : null;
}
