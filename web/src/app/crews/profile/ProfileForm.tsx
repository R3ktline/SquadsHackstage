"use client";
import { useActionState, useEffect, useState } from "react";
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

// The app's logo (NIBIRU or Squads, see .brand-logo) asks the question in a speech bubble.
function Ask({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end gap-3">
      <span className="brand-logo size-14 animate-pop" aria-hidden />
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
  const steps = [needsRules && "rules", !genderFromAccount && "gender", gender === "f" && "verify", gender === "f" && "women", "party", "fan"].filter(Boolean) as string[];
  const [i, setI] = useState(0);
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  // The screen's own back button goes to the previous question first, and leaves the screen only from the first one.
  useEffect(() => {
    if (i === 0) return;
    const back = document.querySelector<HTMLAnchorElement>('header a[aria-label="Înapoi"]');
    const prev = (e: MouseEvent) => { e.preventDefault(); setI(i - 1); };
    back?.addEventListener("click", prev);
    return () => back?.removeEventListener("click", prev);
  }, [i]);
  const answered = { rules: true, gender: !!gender, verify: true, women: true, party: !!party, fan: !!fan }[step];

  return (
    <form action={action}>
      {agree && needsRules && <input type="hidden" name="agree" value="on" />}
      <input type="hidden" name="gender" value={gender ?? ""} />
      {womenOnly && gender === "f" && <input type="hidden" name="women_only" value="on" />}
      <input type="hidden" name="party_style" value={party ?? ""} />
      <input type="hidden" name="fan_level" value={fan ?? ""} />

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
        {step === "verify" && (
          <>
            <Ask>Ca squad-urile doar cu fete să rămână sigure, verificăm că ești femeie.</Ask>
            <div className="flex items-start gap-3 rounded-2xl bg-card p-4 text-[14px] text-muted">
              <Icon name="shield" className="size-5 shrink-0 text-pink" />
              <p>Un selfie video scurt, comparat cu actul de identitate. Nu păstrăm pozele.<br /><b className="text-white">Demo: verificarea e simulată, treci mai departe.</b></p>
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
      <ActionBar>
        {last ? (
          <SubmitButton pendingLabel="Salvăm…" disabled={!answered}>Continuă</SubmitButton>
        ) : (
          <button type="button" className="btn" disabled={!answered}
            onClick={() => { if (step === "rules") setAgree(true); setI(i + 1); }}>
            {step === "rules" ? <><Icon name="check" className="size-4" />Accept regulile</>
              : step === "verify" ? <><Icon name="shield" className="size-4" />Verifică-mă</> : "Continuă"}
          </button>
        )}
      </ActionBar>
    </form>
  );
}
