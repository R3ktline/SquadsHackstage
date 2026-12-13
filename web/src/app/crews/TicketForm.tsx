"use client";
import { useActionState } from "react";
import { claimTicket } from "./actions";
import { ActionBar, FormError } from "./ui";
import SubmitButton from "./SubmitButton";

// codes, sample: the app's demo ticket codes (see brand.ts).
export default function TicketForm({ initial, codes, sample }: { initial?: { first_name: string; email: string; code: string }; codes: string; sample: string }) {
  const [state, action] = useActionState(claimTicket, undefined);
  const v = state?.values ?? initial;
  return (
    <form action={action} key={JSON.stringify(state?.values)}>
      <input type="hidden" name="agree" value="on" />
      <label className="mb-3 block text-[13px] text-muted">Prenume<input name="first_name" defaultValue={v?.first_name} required maxLength={40} autoComplete="given-name" className="field" placeholder="Andrei" /></label>
      <label className="mb-3 block text-[13px] text-muted">Email<input name="email" type="email" defaultValue={v?.email} required maxLength={120} autoComplete="email" className="field" placeholder="andrei@example.com" /></label>
      <label className="block text-[13px] text-muted">Codul de pe bilet<input name="code" defaultValue={v?.code} required maxLength={20} autoCapitalize="characters" className="field uppercase" placeholder={sample} /></label>
      {/* shortcut: demo codes on screen for the pitch; remove when tickets come from the real ticketing system */}
      <p className="mt-2 text-xs text-[#777]">Vârsta o luăm de pe bilet. Coduri demo: {codes}.</p>
      <FormError state={state} />
      <ActionBar>
        <SubmitButton pendingLabel="Verificăm biletul…">Verifică biletul</SubmitButton>
      </ActionBar>
    </form>
  );
}
