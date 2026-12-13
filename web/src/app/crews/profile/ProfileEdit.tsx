"use client";
import { useActionState, useState } from "react";
import { saveProfile } from "../actions";
import { FAN_LEVELS, FormError } from "../ui";
import SubmitButton from "../SubmitButton";

type Initial = { gender: string; women_only: boolean; party_style: string; fan_level: number };

// One setting as a dropdown: label on the left, the native select (styled) on the right.
function Row({ label, name, value, onChange, options }: {
  label: string; name: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[];
}) {
  return (
    <label className="flex min-h-14 items-center justify-between gap-3 px-4">
      <span className="text-[15px]">{label}</span>
      <span className="relative">
        <select name={name} value={value} onChange={e => onChange(e.target.value)}
          className="appearance-none rounded-full bg-raised py-2 pr-9 pl-3.5 text-[14px] font-bold text-white outline-none transition hover:bg-line focus:ring-2 focus:ring-pink">
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-pink" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </span>
    </label>
  );
}

// The profile's settings after onboarding: every answer from the questions, editable in place.
export default function ProfileEdit({ initial, genderFromAccount }: { initial: Initial; genderFromAccount: boolean }) {
  const [state, action] = useActionState(saveProfile, undefined);
  const [v, setV] = useState({ ...initial, women_only: initial.women_only ? "on" : "" });
  const set = (k: keyof typeof v) => (x: string) => setV(p => ({ ...p, [k]: x }));
  const changed = v.gender !== initial.gender || v.party_style !== initial.party_style || Number(v.fan_level) !== initial.fan_level
    || (v.women_only === "on") !== initial.women_only;
  return (
    <form action={action}>
      <div className="divide-y divide-line rounded-2xl bg-card">
        {genderFromAccount
          ? <input type="hidden" name="gender" value={v.gender} />
          : <Row label="Gen" name="gender" value={v.gender} onChange={set("gender")} options={[["f", "Femeie"], ["m", "Bărbat"], ["x", "Altul"]]} />}
        {v.gender === "f" && initial.gender !== "f" && (
          <p className="px-4 py-3 text-[13px] text-muted">Pentru „Femeie” e nevoie de verificare (selfie video + act). <b className="text-white">Demo: simulată.</b></p>
        )}
        {v.gender === "f" && <Row label="Squad-uri" name="women_only" value={v.women_only} onChange={set("women_only")} options={[["on", "Doar cu fete"], ["", "Mixt"]]} />}
        <Row label="Petrecăreț" name="party_style" value={v.party_style} onChange={set("party_style")} options={[["chill", "Chill"], ["activ", "Activ"]]} />
        <Row label="Cât de fan" name="fan_level" value={String(v.fan_level)} onChange={set("fan_level")} options={FAN_LEVELS.map(([, l], i) => [String(i + 1), l] as const)} />
      </div>
      <FormError state={state} />
      {changed && <SubmitButton pendingLabel="Salvăm…" className="btn mt-4 animate-rise">Salvează</SubmitButton>}
    </form>
  );
}
