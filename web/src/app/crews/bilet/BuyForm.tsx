"use client";
import { useActionState } from "react";
import { buyTicket } from "../actions";
import { ActionBar, FormError, Icon } from "../ui";
import SubmitButton from "../SubmitButton";

// Signed in: one button. Not yet: the ticket also opens the account, so it asks for a name and an email.
export default function BuyForm({ event, signedIn }: { event: string; signedIn: boolean }) {
  const [state, action] = useActionState(buyTicket, undefined);
  // shortcut: demo, pre-filled so nobody types; drop with real checkout.
  const v = state?.values ?? { first_name: "Andrei", email: "andrei@example.com" };
  return (
    <form action={action} key={JSON.stringify(v)}>
      <input type="hidden" name="event" value={event} />
      {!signedIn && <>
        <label className="mb-3 block text-[13px] text-muted">Prenume<input name="first_name" defaultValue={v?.first_name} required maxLength={40} autoComplete="given-name" className="field" placeholder="Andrei" /></label>
        <label className="block text-[13px] text-muted">Email<input name="email" type="email" defaultValue={v?.email} required maxLength={120} autoComplete="email" className="field" placeholder="andrei@example.com" /></label>
      </>}
      <FormError state={state} />
      <ActionBar>
        <SubmitButton pendingLabel="Emitem biletul…"><Icon name="ticket" className="size-4" />Cumpără bilet<span className="rounded-full bg-black/15 px-2 py-0.5 text-[11px]">demo, fără plată</span></SubmitButton>
      </ActionBar>
    </form>
  );
}
