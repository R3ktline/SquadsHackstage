"use client";
import { useActionState } from "react";
import { claimTicket } from "./actions";
import { ActionBar, FormError } from "./ui";
import SubmitButton from "./SubmitButton";

export default function TicketForm({ initial }: { initial?: { first_name: string; email: string; code: string } }) {
  const [state, action] = useActionState(claimTicket, undefined);
  const v = state?.values ?? initial;
  return (
    <form action={action} key={JSON.stringify(state?.values)}>
      <input type="hidden" name="agree" value="on" />
      <label className="mb-3 block text-[13px] text-muted">Prenume<input name="first_name" defaultValue={v?.first_name} required maxLength={40} autoComplete="given-name" className="field" placeholder="Andrei" /></label>
      <label className="mb-3 block text-[13px] text-muted">Email<input name="email" type="email" defaultValue={v?.email} required maxLength={120} autoComplete="email" className="field" placeholder="andrei@example.com" /></label>
      <label className="block text-[13px] text-muted">Codul de pe bilet<input name="code" defaultValue={v?.code} required maxLength={20} autoCapitalize="characters" className="field uppercase" placeholder="NIB-1001" /></label>
      {/* shortcut: demo codes on screen for the pitch; remove when tickets come from the real ticketing system */}
      <p className="mt-2 text-xs text-[#777]">Vârsta o luăm de pe bilet. Coduri demo: NIB-RAP, NIB-TRAP, NIB-1001 până la NIB-1010, NIB-17 (17 ani).</p>
      <FormError state={state} />
      <ActionBar>
        <SubmitButton pendingLabel="Verificăm biletul…">Verifică biletul</SubmitButton>
      </ActionBar>
    </form>
  );
}
