"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar, Icon } from "../../ui";
import ReportButton from "./ReportButton";

type Msg = { id: string; user_id: string; body: string; created_at: string };

// Group chat over Supabase Realtime. Row-level security only lets crew members read and post here.
export default function Chat({ crewId, meId, names, initial, prompts }: { crewId: string; meId: string; names: Record<string, string>; initial: Msg[]; prompts: { artist: { name: string; image_url: string | null }; text: string }[] }) {
  // The squad's ice breaker: one question asked by the app, picked from the crew id so every member sees the same one.
  const question = prompts[[...crewId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % prompts.length];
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

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    setError("");
    const { data, error } = await supabase.from("messages").insert({ crew_id: crewId, user_id: meId, body: body.slice(0, 500) }).select().single();
    // 42501: the "post in own crew" policy refused it, here only because the fan is blocked (hidden rating below 15).
    if (error) { setError(error.code === "42501" ? "Nu mai poți scrie în chat: contul tău a fost restricționat după rapoarte confirmate de organizatori." : "Mesajul nu a fost trimis. Verifică conexiunea."); setText(body); } else add(data as Msg);
  }

  return (
    <div data-fill className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-end gap-3 pb-3">
        {/* Auto margins: centred in the free space above the messages (the whole screen while the chat is empty). */}
        <div className="my-auto flex animate-rise flex-col items-center px-4 py-6 text-center">
          <div className="relative grid place-items-center">
            <span className="absolute size-20 animate-ripple rounded-full border border-pink/60" />
            <span className="absolute size-20 animate-ripple rounded-full border border-pink/40 [animation-delay:1.35s]" />
            <Avatar name={question.artist.name} image={question.artist.image_url} size="size-20" className="relative animate-glow ring-2 ring-pink" />
          </div>
          <span className="mt-6 rounded-full bg-pink/15 px-3 py-1 text-[11px] font-bold tracking-widest text-pink uppercase">Întrebarea squad-ului</span>
          <p className="mt-3 max-w-[18rem] text-[22px] font-bold leading-tight">
            {question.text.split(question.artist.name).flatMap((part, i) => i ? [<span key={i} className="text-pink">{question.artist.name}</span>, part] : [part])}
          </p>
          <p className="mt-2 text-[13px] text-muted">{msgs.length ? "Răspunde și tu, apoi stabiliți unde vă vedeți." : "Răspunde primul și sparge gheața."}</p>
        </div>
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
      <form onSubmit={send} className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] flex gap-2 bg-black py-2.5 lg:bottom-0">
        <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder={msgs.some(m => m.user_id === meId) ? "Scrie un mesaj squad-ului…" : "Răspunde la întrebare…"} aria-label="Mesaj"
          className="h-12 min-w-0 flex-1 rounded-full border-[1.5px] border-[#333] bg-card px-4 text-sm outline-none focus:border-pink" />
        <button aria-label="Trimite" disabled={!text.trim()} className="grid size-12 shrink-0 place-items-center rounded-full bg-pink text-black transition active:scale-90 disabled:opacity-40"><Icon name="send" /></button>
      </form>
    </div>
  );
}
