"use client";
import { useActionState } from "react";
import { claimTicket } from "./actions";
import { FormError } from "./ui";

export default function TicketForm() {
  const [state, action, pending] = useActionState(claimTicket, undefined);
  return (
    <form action={action}>
      <label className="mb-3 block text-xs text-[#aaa]">Prenume<input name="first_name" required maxLength={40} autoComplete="given-name" className="field" placeholder="Andrei" /></label>
      <label className="mb-3 block text-xs text-[#aaa]">Email<input name="email" type="email" required maxLength={120} autoComplete="email" className="field" placeholder="andrei@example.com" /></label>
      <label className="mb-3 block text-xs text-[#aaa]">Cod bilet<input name="code" required maxLength={20} autoCapitalize="characters" className="field uppercase" placeholder="NIB-1001" /></label>
      <button className="btn mt-2" disabled={pending}>{pending ? "Verificăm…" : "Verifică biletul"}</button>
      <FormError state={state} />
      {/* shortcut: demo codes on screen for the pitch; remove when tickets come from the real ticketing system */}
      <p className="mt-4 text-center text-[11px] text-[#777]">Coduri demo: NIB-RAP · NIB-TRAP · NIB-1001…1010 · NIB-17 (17 ani)</p>
    </form>
  );
}
