"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// Panels side by side: swipe left/right (or tap a tab) to switch. The box takes the height of the panel on screen,
// so a short panel doesn't leave the tallest one's empty space under it. overflow-y-hidden: otherwise the taller
// panels make the box scroll vertically itself, and the mouse wheel over it moves the box instead of the page.
// min-h: a short panel would shrink the box away from under the pointer/finger, and swiping there does nothing.
export default function SwipeTabs({ tabs, children }: { tabs: string[]; children: ReactNode }) {
  const panels = Children.toArray(children);
  const box = useRef<HTMLDivElement>(null);
  // Swipe position in panels (0 … n-1, fractional mid-swipe): drives the pink pill and the panels' fade as the finger moves.
  const [pos, setPos] = useState(0);
  const active = Math.round(pos);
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
        <div role="tablist" className="relative grid rounded-full bg-card p-1 text-[13px] font-bold" style={{ gridTemplateColumns: `repeat(${panels.length}, 1fr)` }}>
          {/* The pink pill slides under the tabs with the finger, instead of jumping when the swipe ends. */}
          <span aria-hidden className="absolute inset-y-1 left-1 rounded-full bg-pink shadow-[0_4px_16px_-4px_#ff93d9aa]"
            style={{ width: `calc((100% - 0.5rem) / ${panels.length})`, transform: `translateX(${pos * 100}%)` }} />
          {tabs.slice(0, panels.length).map((text, i) => (
            <button key={text} type="button" role="tab" aria-selected={i === active} onClick={() => go(i)}
              className={`relative flex min-h-10 items-center justify-center rounded-full px-1 text-center leading-tight transition-colors duration-200 ${i === active ? "text-black" : "text-muted hover:text-white"}`}>{text}</button>
          ))}
        </div>
      </nav>
      <div ref={box} onScroll={e => setPos(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)}
        className="flex snap-x snap-mandatory items-start min-h-[calc(100dvh-20rem)] overflow-x-auto overflow-y-hidden overscroll-x-contain transition-[height] duration-300 [scrollbar-width:none]"
        style={{ height }}>
        {/* The panel leaving fades and shrinks a little while the one coming in grows to full size. */}
        {panels.map((p, i) => {
          const away = Math.min(1, Math.abs(pos - i));
          return <div key={i} role="tabpanel" className="w-full shrink-0 snap-start snap-always origin-top motion-reduce:!transform-none motion-reduce:!opacity-100"
            style={{ opacity: 1 - away * 0.6, transform: `scale(${1 - away * 0.06})` }}>{p}</div>;
        })}
      </div>
    </>
  );
}
