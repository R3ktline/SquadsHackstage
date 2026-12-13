import { Icon, type IconName } from "./crews/ui";

// Start of the demo: the same Crews engine in two apps. Each door sets the brand cookie (/api/brand) and opens its app.
// Colours are fixed here (not the brand accent): both apps are on screen at once.
const APPS = [
  {
    brand: "nibiru", name: "NIBIRU Squad", logo: "/app/assets/logo.png", accent: "#ff93d9", cta: "Deschide aplicația NIBIRU",
    tagline: "Integrat în aplicația NIBIRU",
    points: [["user", "Contul și biletele vin din NIBIRU"], ["ticket", "Festivalurile NIBIRU: Beach, Please!, Galaxia, STARDUST…"], ["music", "Squad-uri pentru seturile de la festival"]],
  },
  {
    brand: "squads", name: "Squads", logo: "/squads/logo.svg", accent: "#c6f432", cta: "Deschide Squads",
    tagline: "Aplicație de sine stătătoare, pentru orice petrecere sau eveniment live",
    points: [["ticket", "Intri cu codul de pe bilet, fără alt cont"], ["music", "Concert acustic, rooftop party, concert INNA, club night"], ["users", "Orice organizator își adaugă evenimentele"]],
  },
] as const;

// What both apps share: one implementation each (src/lib, supabase/migrations), nothing copied.
const SHARED: [IconName, string][] = [
  ["heart", "Potrivire după gust"], ["shield", "Reguli, raportări, rating ascuns"], ["pin", "Punct de întâlnire public"],
  ["chat", "Chat de grup"], ["flag", "Ecranul organizatorilor"],
];

export default function Start() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center px-5 py-12">
      {/* Back from Squads inside the desktop phone frame: take over the whole tab, like the NIBIRU mock does. */}
      <script dangerouslySetInnerHTML={{ __html: "if(self!==top)top.location.href=location.href" }} />
      <p className="text-[13px] font-semibold uppercase tracking-wider text-[#888]">Demo</p>
      <h1 className="mt-2 text-[34px] leading-tight font-black lg:text-[48px]">Un motor, două aplicații</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-[#bbb]">
        Același cod pentru potrivire, siguranță, chat și organizatori. Se schimbă doar aplicația în care rulează: integrat în NIBIRU sau pe cont propriu.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {APPS.map(app => (
          <a key={app.brand} href={`/api/brand?b=${app.brand}`} style={{ "--a": app.accent } as React.CSSProperties}
            className="group flex flex-col rounded-3xl border-[1.5px] border-[#2a2a2a] bg-[#111] p-6 transition hover:-translate-y-1 hover:border-(--a)">
            <span className="flex items-center gap-3">
              <img src={app.logo} alt="" className="size-12 rounded-2xl" />
              <span><b className="block text-[22px] leading-tight">{app.name}</b><span className="text-[13px] text-[#aaa]">{app.tagline}</span></span>
            </span>
            <ul className="mt-5 flex-1 space-y-2.5">
              {app.points.map(([icon, text]) => (
                <li key={text} className="flex items-center gap-3 text-[14px]"><Icon name={icon} className="size-[18px] text-(--a)" />{text}</li>
              ))}
            </ul>
            <span className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-(--a) px-5 text-[15px] font-bold text-black">
              {app.cta}<Icon name="arrow" className="size-4 transition group-hover:translate-x-1" />
            </span>
          </a>
        ))}
      </div>

      <h2 className="mt-10 text-[13px] font-semibold uppercase tracking-wider text-[#888]">Comun pentru amândouă</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {SHARED.map(([icon, text]) => (
          <li key={text} className="inline-flex items-center gap-2 rounded-full border border-[#333] px-3.5 py-2 text-[13px]"><Icon name={icon} className="size-4 text-[#bbb]" />{text}</li>
        ))}
      </ul>
      <p className="mt-6 text-[13px] text-[#888]">
        Organizatori: <a href="/admin" className="font-bold text-white underline-offset-4 hover:underline">/admin</a> (parola demo: <b className="text-white">demo</b>). Arată datele aplicației deschise ultima dată.
      </p>
    </main>
  );
}
