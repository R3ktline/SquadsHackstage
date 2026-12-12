"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// Panels side by side: swipe left/right (or tap a tab) to switch. The box takes the height of the panel on screen,
// so a short panel doesn't leave the tallest one's empty space under it. overflow-y-hidden: otherwise the taller
// panels make the box scroll vertically itself, and the mouse wheel over it moves the box instead of the page.
// min-h: a short panel would shrink the box away from under the pointer/finger, and swiping there does nothing.
export default function SwipeTabs({ tabs, children }: { tabs: string[]; children: ReactNode }) {
  const panels = Children.toArray(children);
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const panel = box.current?.children[active] as HTMLElement | undefined;
    if (!panel) return;
    const fit = () => setHeight(panel.scrollHeight);
    fit();
    const watch = new ResizeObserver(fit); // <details> opening, images loading
    watch.observe(panel);
    return () => watch.disconnect();
  }, [active]);

  const go = (i: number) => box.current?.scrollTo({ left: i * box.current.clientWidth, behavior: "smooth" });
  if (panels.length < 2) return <>{panels}</>;
  return (
    <>
      <nav className="sticky top-0 z-10 -mx-4 mb-4 bg-black/95 px-4 py-2 lg:mx-0 lg:px-0">
        <div role="tablist" className="grid gap-1 rounded-full bg-card p-1 text-[13px] font-bold" style={{ gridTemplateColumns: `repeat(${panels.length}, 1fr)` }}>
          {tabs.slice(0, panels.length).map((text, i) => (
            <button key={text} type="button" role="tab" aria-selected={i === active} onClick={() => go(i)}
              className={`flex min-h-10 items-center justify-center rounded-full px-1 text-center leading-tight transition ${i === active ? "bg-pink text-black" : "text-muted hover:text-white"}`}>{text}</button>
          ))}
        </div>
      </nav>
      <div ref={box} onScroll={e => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory items-start min-h-[calc(100dvh-10rem)] overflow-x-auto overflow-y-hidden overscroll-x-contain transition-[height] duration-300 [scrollbar-width:none]"
        style={{ height }}>
        {panels.map((p, i) => <div key={i} role="tabpanel" className="w-full shrink-0 snap-start snap-always">{p}</div>)}
      </div>
    </>
  );
}
