"use client";
import { useRef, useState } from "react";
import { report } from "../../actions";
import { Icon } from "../../ui";

const REASONS = ["Hărțuire sau amenințări", "Comportament nepotrivit", "Spam sau înșelătorie", "Altceva"];

export default function ReportButton({ crewId, messageId, label, big }: { crewId: string; messageId: string | null; label: string; big?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"form" | "sending" | "sent" | "failed">("form");
  async function submit(form: FormData) {
    setState("sending");
    const { ok } = await report(crewId, messageId, String(form.get("reason")));
    setState(ok ? "sent" : "failed");
  }
  return (
    <>
      <button type="button" aria-label={label} onClick={() => { setState("form"); dialog.current?.showModal(); }}
        className={`grid shrink-0 place-items-center rounded-full ${big ? "size-11 border-[1.5px] border-[#444] text-bad" : "size-9 text-[#777]"}`}>
        <Icon name="flag" className={big ? "size-5" : "size-4"} />
      </button>
      <dialog ref={dialog} className="m-auto w-[340px] max-w-[92vw] rounded-2xl border border-[#333] bg-card p-5 text-white backdrop:bg-black/70">
        {state === "sent" ? (
          <div className="text-center">
            <Icon name="check" className="mx-auto mb-1 size-11 text-ok" />
            <h2 className="text-lg font-bold">Trimis echipei de securitate</h2>
            <p className="mt-1.5 mb-3 text-[13px] text-[#aaa]">Mulțumim. Echipa de securitate a festivalului va verifica raportul.</p>
            <button className="btn" onClick={() => dialog.current?.close()}>Închide</button>
          </div>
        ) : (
          <form action={submit}>
            <h2 className="text-lg font-bold">{label}</h2>
            <p className="mt-1.5 mb-2 text-[13px] text-[#aaa]">Raportul ajunge direct la echipa de securitate a festivalului. Membrii squad-ului nu văd cine a raportat.</p>
            {REASONS.map((r, i) => (
              <label key={r} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-line text-[13px]">
                <input type="radio" name="reason" value={r} defaultChecked={i === 0} className="size-5 accent-pink" />{r}
              </label>
            ))}
            {state === "failed" && <p className="msg-bad mt-3">Nu am putut trimite raportul. Încearcă din nou.</p>}
            <button className="btn mt-4" disabled={state === "sending"}>Trimite raportul</button>
            <button type="button" className="btn-outline mt-2.5" onClick={() => dialog.current?.close()}>Anulează</button>
          </form>
        )}
      </dialog>
    </>
  );
}
