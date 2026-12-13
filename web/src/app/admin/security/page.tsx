import { supabaseAdmin } from "@/lib/supabase/server";
import AutoRefresh from "@/app/crews/AutoRefresh";
import { confirmReport } from "../actions";
import { fanRatings } from "../ratings";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

type Row = {
  id: string; reason: string; created_at: string; status: string;
  messages: { id: string; body: string; user_id: string; users: { first_name: string } | null } | null;
  crews: { id: string; messages: { id: string; body: string; created_at: string; users: { first_name: string } | null }[]; sets: { stage: string; day: string; start_time: string; artists: { name: string } } };
};

export default async function SecurityInbox() {
  const [{ data }, ratingOf] = await Promise.all([supabaseAdmin()
    .from("reports")
    .select("id, reason, created_at, status, messages(id, body, user_id, users(first_name)), crews(id, messages(id, body, created_at, users(first_name)), sets(stage, day, start_time, artists(name)))")
    .order("created_at", { ascending: false })
    .order("created_at", { referencedTable: "crews.messages" }), fanRatings()]);
  const reports = (data ?? []) as unknown as Row[];
  return (
    <>
      <AutoRefresh seconds={4} />
      <h2 className="mb-3 text-lg font-bold">Inbox securitate <span className="text-muted">· {reports.length}</span></h2>
      {!reports.length && <p className="msg-info">Niciun raport. Rapoartele din chaturile squad-urilor apar aici în câteva secunde.</p>}
      <ul className="space-y-3">
        {reports.map(r => (
          <li key={r.id} className="card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b className="text-bad">{r.reason}</b>
              <time className="text-xs text-muted">{new Date(r.created_at).toLocaleString("ro-RO", { dateStyle: "short", timeStyle: "medium" })}</time>
            </div>
            <p className="mt-1 text-sm text-[#fff2fb]/80">
              Squad {r.crews.id.slice(0, 8)} · {r.crews.sets.artists.name} · {r.crews.sets.stage} · {r.crews.sets.day} {r.crews.sets.start_time.slice(0, 5)}
            </p>
            <p className="mt-2 rounded-xl bg-black p-3 text-sm">{r.messages ? `„${r.messages.body}”` : "Raport pentru întregul squad (fără mesaj anume)"}</p>
            {r.messages && (() => {
              const rating = ratingOf(r.messages.user_id).rating;
              const confirmed = r.status === "confirmed";
              return (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                  <span>
                    Autor: <b>{r.messages.users?.first_name ?? "?"}</b> · rating{" "}
                    <b className={rating < 35 ? "text-bad" : ""}>{rating}</b>
                  </span>
                  <form action={confirmReport.bind(null, r.id, !confirmed)} className="ml-auto">
                    <button className={confirmed ? "rounded-full border border-[#444] px-4 py-1.5 text-muted" : "rounded-full bg-bad-bg px-4 py-1.5 text-bad"}>
                      {confirmed ? "Confirmat (−15) · Anulează" : "Confirmă raportul (−15 rating)"}
                    </button>
                  </form>
                </div>
              );
            })()}
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-muted">Istoric chat ({r.crews.messages.length} mesaje)</summary>
              <ul className="mt-2 space-y-1">
                {r.crews.messages.map(m => (
                  <li key={m.id} className={m.id === r.messages?.id ? "rounded-lg bg-bad/20 px-2 py-1" : "px-2 py-1"}>
                    <span className="text-xs text-muted">{new Date(m.created_at).toLocaleTimeString("ro-RO", { timeStyle: "short" })}</span>{" "}
                    <b>{m.users?.first_name ?? "?"}:</b> {m.body}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
