"use client";
import { useActionState, useState } from "react";
import { saveProfile } from "../actions";
import { ActionBar, FormError, Icon } from "../ui";
import SubmitButton from "../SubmitButton";

type Initial = { gender: string | null; women_only: boolean; party_style: string | null; fan_level: number | null };

function Choice({ name, value, label, checked, onChange }: { name: string; value: string; label: string; checked: boolean; onChange?: () => void }) {
  return (
    <label className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-[#333] px-3 text-center text-[13px] font-medium transition has-checked:animate-pop has-checked:border-pink has-checked:bg-[#2a1726] has-focus-visible:outline-2 has-focus-visible:outline-pink active:scale-95">
      <input type="radio" name={name} value={value} defaultChecked={checked} onChange={onChange} className="sr-only" required />
      {label}
    </label>
  );
}

export default function ProfileForm({ initial }: { initial: Initial }) {
  const [state, action] = useActionState(saveProfile, undefined);
  const [gender, setGender] = useState(initial.gender);
  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Gen</legend>
        <div className="flex gap-2">
          {[["f", "Femeie"], ["m", "Bărbat"], ["x", "Altul / prefer să nu spun"]].map(([v, l]) => (
            <Choice key={v} name="gender" value={v} label={l} checked={initial.gender === v} onChange={() => setGender(v)} />
          ))}
        </div>
        {gender === "f" && (
          <label className="mt-3 flex min-h-12 animate-rise items-center gap-3 rounded-xl bg-card px-4 text-[13px]">
            <input type="checkbox" name="women_only" defaultChecked={initial.women_only} className="size-5 accent-pink" />
            Vreau doar crew-uri cu femei
          </label>
        )}
        <p className="mt-2 text-[11px] leading-snug text-muted">Într-un crew mixt nu vei fi niciodată singura femeie: sunt minimum două.</p>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">Ce fel de petrecăreț ești?</legend>
        <div className="flex gap-2">
          <Choice name="party_style" value="chill" label="Chill" checked={initial.party_style === "chill"} />
          <Choice name="party_style" value="activ" label="Activ, în față la scenă" checked={initial.party_style === "activ"} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">Cât de mare fan ești?</legend>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(n => <Choice key={n} name="fan_level" value={String(n)} label={String(n)} checked={initial.fan_level === n} />)}
        </div>
        <p className="mt-2 flex justify-between text-[11px] text-muted"><span>Ascult ocazional</span><span>Știu toate versurile</span></p>
      </fieldset>

      <p className="flex items-start gap-2 text-[13px] leading-snug text-muted"><Icon name="shield" className="mt-0.5 size-4 text-sky" />Nu folosim locația ta și nici orașul din care vii. Potrivirea ține cont doar de muzică, vârstă și aceste răspunsuri.</p>
      <FormError state={state} />
      <ActionBar hint="Urmează: artiștii pe care îi asculți.">
        <SubmitButton pendingLabel="Salvăm…">Continuă</SubmitButton>
      </ActionBar>
    </form>
  );
}
