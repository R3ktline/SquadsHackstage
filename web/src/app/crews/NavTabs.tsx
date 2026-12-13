"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "./ui";

// The bottom bar's tabs: the active one is the pink pill with its name; tapping another tab slides the pill and the name
// over to it right away (before the page arrives), so the bar answers the tap instead of waiting for the navigation.
export default function NavTabs({ tabs }: { tabs: (readonly [IconName, string, string])[] }) {
  const path = usePathname();
  const [tapped, setTapped] = useState<{ href: string; on: string }>();
  // The tab whose page this is; any other Crews screen (a set, a chat) belongs to SQUAD.
  const current = tabs.find(([, href]) => href !== "/crews" && path.startsWith(href))?.[1] ?? "/crews";
  const active = tapped?.on === path ? tapped.href : current;
  return tabs.map(([icon, href, label]) => {
    const on = href === active;
    const props = {
      href, "aria-label": label, "aria-current": on ? ("page" as const) : undefined,
      onClick: () => setTapped({ href, on: path }),
      className: `flex h-11 items-center rounded-full transition-all duration-300 ease-out active:scale-90 ${on ? "gap-2 bg-pink px-5 text-black" : "gap-0 px-3 hover:-translate-y-0.5 hover:text-pink"}`,
      children: <>
        <Icon name={icon} />
        <span className={`overflow-hidden text-xs font-bold whitespace-nowrap uppercase transition-all duration-300 ease-out ${on ? "max-w-24 opacity-100" : "max-w-0 opacity-0"}`}>{label}</span>
      </>,
    };
    return href.startsWith("/crews") ? <Link key={href} {...props} /> : <a key={href} {...props} />;
  });
}
