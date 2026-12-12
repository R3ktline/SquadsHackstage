import { supabaseAdmin } from "@/lib/supabase/server";
import AutoRefresh from "@/app/crews/AutoRefresh";

// Live data on every request (never prerendered at build time).
export const dynamic = "force-dynamic";

type Row = {
  id: string; reason: string; created_at: string; status: string;
  messages: { body: string } | null;
  crews: { id: string; sets: { stage: string; day: string; start_time: string; artists: { name: string } } };
};

export default async function SecurityInbox() {
  const { data } = await supabaseAdmin()
    .from("reports")
    .select("id, reason, created_at, status, messages(body), crews(id, sets(stage, day, start_time, artists(name)))")
    .order("created_at", { ascending: false });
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
          </li>
        ))}
      </ul>
    </>
  );
}
