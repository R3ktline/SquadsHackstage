"use client";
import { useState, useTransition } from "react";
import { setWomenOnlyAt } from "../../actions";
import { Icon } from "../../ui";

// "Doar fete" for this set only: starts from the profile choice, can differ from set to set.
export default function WomenOnlyToggle({ setId, initial }: { setId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <label className="mt-4 flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-card px-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-soft"><Icon name="girls" className="size-[18px]" /></span>
      <span className="flex-1 text-[14px] font-medium">Doar fete la acest set</span>
      <input type="checkbox" role="switch" checked={on} disabled={pending} className="peer sr-only"
        onChange={e => { const v = e.target.checked; setOn(v); start(() => setWomenOnlyAt(setId, v)); }} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-raised transition peer-checked:bg-pink peer-focus-visible:outline-2 peer-focus-visible:outline-pink after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}
