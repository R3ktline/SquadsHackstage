"use client";
import { useEffect, useState } from "react";

// On a desktop, Crews opens inside the same phone mock as the NIBIRU app (/app/index.html).
// The page loads in an iframe 412px wide, so the mobile layout, fixed bars and dvh all behave as on a phone.
// Demo switcher left of the phone. The NIBIRU mock (public/app/index.html, .switch) draws the same panel: keep in step.
const APPS = [
  { key: "nibiru", name: "NIBIRU Squad", sub: "În aplicația unui festival", logo: "/app/assets/logo.png", accent: "#ff93d9" },
  { key: "squads", name: "Squads", sub: "Evenimente din toată țara", logo: "/squads/logo.svg", accent: "#c6f432" },
];

export default function PhoneFrame({ brand, children }: { brand: string; children: React.ReactNode }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { if (document.documentElement.classList.contains("framed")) setSrc(location.href); }, []);
  if (!src) return <div className="crews-app">{children}</div>;
  return (
    <div className="fixed inset-0 grid place-items-center bg-[#1d1d22]">
      <nav aria-label="Schimbă aplicația" className="absolute top-1/2 right-[calc(50%+260px)] hidden w-[230px] -translate-y-1/2 flex-col gap-2 min-[1000px]:flex">
        <p className="mb-1 text-[12px] font-semibold tracking-wider text-[#888] uppercase">Același Squad, în</p>
        {APPS.map(a => (
          <a key={a.key} href={`/api/brand?b=${a.key}`} aria-current={a.key === brand ? "page" : undefined}
            style={{ borderColor: a.key === brand ? a.accent : "#2a2a2a" }}
            className="flex items-center gap-3 rounded-2xl border-[1.5px] bg-[#111] p-3 transition hover:-translate-y-0.5">
            <img src={a.logo} alt="" className="size-10 rounded-xl" />
            <span><b className="block text-[15px] leading-tight">{a.name}</b><span className="text-[12px] text-[#aaa]">{a.sub}</span></span>
          </a>
        ))}
        <a href="/admin" className="mt-2 text-[13px] text-[#888] hover:text-white">Ecranul organizatorilor</a>
        <a href="/" className="text-[13px] text-[#888] hover:text-white">Ecranul de start</a>
      </nav>
      <div className="relative flex h-[892px] w-[412px] flex-col overflow-hidden rounded-[38px] bg-black shadow-[0_0_0_10px_#0c0c0e,0_0_0_11px_#333,0_30px_80px_#000a]">
        <div className="flex h-[38px] flex-none items-center justify-between px-[22px] text-[11.5px] font-medium" aria-hidden>
          <span>10:25</span>
          <span className="flex items-center gap-1.5">
            <b className="text-[10px]">4G⁺</b>
            <span className="flex h-[9px] items-end gap-[1.5px]">{[3, 5, 7, 9].map(h => <i key={h} className="w-[2.5px] rounded-[1px] bg-white" style={{ height: h }} />)}</span>
            <span className="rounded-[3px] border-[1.5px] border-white bg-white px-[3px] text-[8px] leading-[9px] font-bold text-black">88</span>
          </span>
        </div>
        {/* shortcut: the address bar keeps the first URL; navigation inside the phone is not mirrored, so a reload starts over */}
        <iframe src={src} title="Squad" className="w-full flex-1 border-0" />
        <span className="pointer-events-none absolute bottom-[5px] left-1/2 h-[3px] w-[90px] -translate-x-1/2 rounded-[3px] bg-white" />
      </div>
    </div>
  );
}
