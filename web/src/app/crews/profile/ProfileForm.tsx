"use client";
import { useActionState, useState } from "react";
import { saveProfile } from "../actions";
import { ActionBar, FAN_LEVELS, FormError, Icon, RuleList, type IconName } from "../ui";
import SubmitButton from "../SubmitButton";

type Initial = { gender: string | null; women_only: boolean; party_style: string | null; fan_level: number | null };

// One big tappable answer, like a Duolingo onboarding card.
function Card({ icon, label, hint, on, onClick }: { icon: IconName; label: string; hint?: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={`flex w-full items-center gap-3.5 rounded-2xl border-2 border-b-4 px-4 py-2.5 text-left transition active:translate-y-0.5 active:border-b-2 ${on ? "animate-pop border-pink bg-[#2a1726]" : "border-[#333] bg-card"}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-full transition ${on ? "bg-pink text-black" : "bg-raised text-pink"}`}><Icon name={icon} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[15px]">{label}</b>{hint && <span className="text-[13px] text-muted">{hint}</span>}</span>
    </button>
  );
}

// The NIBIRU logo asks the question in a speech bubble.
function Ask({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end gap-3">
      <img src="/app/assets/logo.png" alt="" className="size-14 shrink-0 animate-pop" />
      <p className="relative rounded-2xl border-2 border-[#333] px-4 py-2.5 text-[16px] font-bold leading-snug">{children}</p>
    </div>
  );
}

// One question per screen. Fans from their NIBIRU account skipped the rules screen (needsRules) and their gender
// comes from the account. Answers live in state and go to the server as hidden fields.
export default function ProfileForm({ initial, needsRules, genderFromAccount }: { initial: Initial; needsRules: boolean; genderFromAccount: boolean }) {
  const [state, action] = useActionState(saveProfile, undefined);
  const [agree, setAgree] = useState(!needsRules);
  const [gender, setGender] = useState(initial.gender);
  const [womenOnly, setWomenOnly] = useState(initial.women_only);
  const [party, setParty] = useState(initial.party_style);
  const [fan, setFan] = useState(initial.fan_level);
  const steps = [needsRules && "rules", !genderFromAccount && "gender", gender === "f" && "women", "party", "fan"].filter(Boolean) as string[];
  const [i, setI] = useState(0);
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const answered = { rules: true, gender: !!gender, women: true, party: !!party, fan: !!fan }[step];

  return (
    <form action={action}>
      {agree && needsRules && <input type="hidden" name="agree" value="on" />}
      <input type="hidden" name="gender" value={gender ?? ""} />
      {womenOnly && gender === "f" && <input type="hidden" name="women_only" value="on" />}
      <input type="hidden" name="party_style" value={party ?? ""} />
      <input type="hidden" name="fan_level" value={fan ?? ""} />

      <div className="mb-4 flex items-center gap-2" aria-label={`Întrebarea ${i + 1} din ${steps.length}`}>
        {i > 0 && <button type="button" onClick={() => setI(i - 1)} aria-label="Întrebarea anterioară" className="grid size-8 place-items-center rounded-full text-muted"><Icon name="back" className="size-4" /></button>}
        <div className="flex flex-1 gap-1">{steps.map((s, n) => <span key={s} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${n <= i ? "bg-pink" : "bg-line"}`} />)}</div>
      </div>

      <div key={step} className="animate-rise" role={step === "rules" ? undefined : "radiogroup"}>
        {step === "rules" && (
          <>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-ok-bg px-3 py-1.5 text-[13px] font-bold text-ok"><Icon name="check" className="size-4" /> Bilet verificat</p>
            <Ask>Înainte de squad, regulile pe care le respectăm toți:</Ask>
            <RuleList compact />
          </>
        )}
        {step === "gender" && (
          <>
            <Ask>Cum te identifici?</Ask>
            <div className="space-y-2.5">
              {([["f", "woman", "Femeie"], ["m", "man", "Bărbat"], ["x", "user", "Altul / prefer să nu spun"]] as const).map(([v, e, l]) => (
                <Card key={v} icon={e} label={l} on={gender === v} onClick={() => setGender(v)} />
              ))}
            </div>
          </>
        )}
        {step === "women" && (
          <>
            <Ask>Cu cine vrei să mergi?</Ask>
            <div className="space-y-2.5">
              <Card icon="girls" label="Doar cu fete" on={womenOnly} onClick={() => setWomenOnly(true)} />
              <Card icon="users" label="Squad mixt" hint="Nu ești niciodată singura fată. Poți schimba la fiecare set." on={!womenOnly} onClick={() => setWomenOnly(false)} />
            </div>
          </>
        )}
        {step === "party" && (
          <>
            <Ask>Ce fel de petrecăreț ești?</Ask>
            <div className="space-y-2.5">
              <Card icon="sofa" label="Chill" hint="Mai în spate, vibe relaxat" on={party === "chill"} onClick={() => setParty("chill")} />
              <Card icon="bolt" label="Activ" hint="În față la scenă, sar tot concertul" on={party === "activ"} onClick={() => setParty("activ")} />
            </div>
          </>
        )}
        {step === "fan" && (
          <>
            <Ask>Cât de mare fan ești?</Ask>
            <div className="space-y-2">
              {FAN_LEVELS.map(([e, l, h], n) => <Card key={l} icon={e} label={l} hint={h} on={fan === n + 1} onClick={() => setFan(n + 1)} />)}
            </div>
          </>
        )}
      </div>

      <FormError state={state} />
      <ActionBar hint={last ? "Urmează: artiștii pe care îi asculți." : undefined}>
        {last ? (
          <SubmitButton pendingLabel="Salvăm…" disabled={!answered}>Continuă</SubmitButton>
        ) : (
          <button type="button" className="btn" disabled={!answered}
            onClick={() => { if (step === "rules") setAgree(true); setI(i + 1); }}>
            {step === "rules" ? <><Icon name="check" className="size-4" />Accept regulile</> : "Continuă"}
          </button>
        )}
      </ActionBar>
    </form>
  );
}
