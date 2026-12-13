// The app around the Crews screens: what changes between NIBIRU Squad (inside the NIBIRU app) and Squads (on its own).
// Server only (reads the brand cookie); the screens themselves and everything in ui.tsx are the same for both.
import Link from "next/link";
import { getBrand } from "@/lib/brand";
import BackButton from "./BackButton";
import { ActionBar, Icon, STEPS } from "./ui";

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

async function Rail({ step, aside }: { step?: number; aside?: React.ReactNode }) {
  const brand = await getBrand();
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-8 py-10 lg:flex">
      <a href={brand.hosted ? brand.home : "/crews"} className="flex items-center gap-3">
        <span className="brand-logo size-9" aria-hidden />
        <span className="text-lg font-bold">{brand.name}</span>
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
      {brand.hosted && <a href={brand.home} className="btn-quiet mt-auto self-start"><Icon name="back" className="size-4" />Înapoi în aplicația NIBIRU</a>}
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

// Phones and tablets. NIBIRU: the NIBIRU app's bottom bar with the Crew tab active; the other tabs go back to the app.
// Squads: its own tabs, all inside Crews.
export async function BottomNav() {
  const brand = await getBrand();
  const tabs = brand.hosted
    ? ([["ticket", "/app/index.html#events", "Evenimente"], ["pin", "/app/index.html#map", "Hartă"], ["cal", "/app/index.html#calendar", "Program"], ["user", "/app/index.html#profile", "Profil"]] as const)
    : ([["cal", "/crews/calendar", "Calendar"], ["search", "/crews/lineup", "Lineup"], ["music", "/crews/artists", "Artiști"], ["user", "/crews/profile", "Profil"]] as const);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#222] bg-black pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-16 max-w-[600px] items-center justify-around px-2">
        {brand.hosted && <a href={brand.home} className="grid size-11 place-items-center transition hover:-translate-y-0.5 hover:text-pink active:scale-90" aria-label="Acasă"><Icon name="home" /></a>}
        <Link href="/crews" className="flex h-10 items-center gap-2.5 rounded-full bg-pink px-5 text-black transition hover:scale-105 active:scale-95" aria-current="page">
          <Icon name="users" /> <span className="text-xs font-bold">SQUAD</span>
        </Link>
        {tabs.map(([icon, href, label]) => (
          <a key={href} href={href} className="grid size-11 place-items-center transition hover:-translate-y-0.5 hover:text-pink active:scale-90" aria-label={label}>
            <Icon name={icon} />
          </a>
        ))}
      </div>
    </nav>
  );
}
