"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Icon } from "../../ui";
import ReportButton from "./ReportButton";

const QUICK = ["Salut! Abia aștept concertul", "Port un tricou negru", "Ne vedem la punctul de întâlnire"];

type Msg = { id: string; user_id: string; body: string; created_at: string };

// Group chat over Supabase Realtime. Row-level security only lets crew members read and post here.
export default function Chat({ crewId, meId, names, initial }: { crewId: string; meId: string; names: Record<string, string>; initial: Msg[] }) {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [msgs, setMsgs] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set(initial.map(m => m.id))); // only messages that arrive now animate in
  const router = useRouter();
  const known = useRef(names);
  known.current = names;
  // Someone who joined after this page loaded: reload the member names from the server (browsers can't read users).
  const add = (m: Msg) => {
    if (!known.current[m.user_id]) router.refresh();
    setMsgs(list => (list.some(x => x.id === m.id) ? list : [...list, m]));
  };

  useEffect(() => {
    const channel = supabase
      .channel(`crew:${crewId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `crew_id=eq.${crewId}` }, p => add(p.new as Msg))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, crewId, router]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function send(e: React.FormEvent, quick?: string) {
    e.preventDefault();
    const body = (quick ?? text).trim();
    if (!body) return;
    setText("");
    setError("");
    const { data, error } = await supabase.from("messages").insert({ crew_id: crewId, user_id: meId, body: body.slice(0, 500) }).select().single();
    if (error) { setError("Mesajul nu a fost trimis. Verifică conexiunea."); setText(body); } else add(data as Msg);
  }

  return (
    <div className="flex min-h-[calc(100dvh-15rem)] flex-col lg:min-h-[calc(100dvh-12rem)]">
      <div className="flex flex-1 flex-col justify-end gap-3 pb-3">
        {!msgs.length && (
          <p className="mb-auto pt-[20dvh] text-center text-[13px] text-muted">Niciun mesaj încă. Spune salut și cum te recunosc la punctul de întâlnire.</p>
        )}
        {msgs.map(m => m.user_id === meId ? (
          <div key={m.id} className={`flex justify-end ${seen.current.has(m.id) ? "" : "animate-msg"}`}>
            <p className="max-w-[78%] rounded-2xl rounded-br-sm bg-pink px-3 py-2 text-[13px] leading-snug text-black">{m.body}</p>
          </div>
        ) : (
          <div key={m.id} className={`flex items-end gap-1 ${seen.current.has(m.id) ? "" : "animate-msg"}`}>
            <p className="max-w-[78%] rounded-2xl rounded-bl-sm bg-[#1c1c1c] px-3 py-2 text-[13px] leading-snug">
              <b className="mb-0.5 block text-[11px] text-pink">{names[m.user_id] ?? "Fost membru"}</b>{m.body}
            </p>
            <ReportButton crewId={crewId} messageId={m.id} label="Raportează mesajul" />
          </div>
        ))}
        <div ref={end} />
      </div>
      {error && <p className="msg-bad mb-2">{error}</p>}
      {!msgs.some(m => m.user_id === meId) && (
        <div className="flex flex-wrap gap-2 pb-1">
          {QUICK.map(q => (
            <button key={q} type="button" onClick={e => send(e, q)} className="min-h-10 rounded-full border border-pink/50 px-3.5 text-[13px] text-pink transition active:scale-95">{q}</button>
          ))}
        </div>
      )}
      <form onSubmit={send} className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] flex gap-2 bg-black py-2.5 lg:bottom-0">
        <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder="Scrie un mesaj crew-ului…" aria-label="Mesaj"
          className="h-12 min-w-0 flex-1 rounded-full border-[1.5px] border-[#333] bg-card px-4 text-sm outline-none focus:border-pink" />
        <button aria-label="Trimite" disabled={!text.trim()} className="grid size-12 shrink-0 place-items-center rounded-full bg-pink text-black transition active:scale-90 disabled:opacity-40"><Icon name="send" /></button>
      </form>
    </div>
  );
}
