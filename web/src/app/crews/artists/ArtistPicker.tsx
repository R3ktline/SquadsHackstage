"use client";
import { useActionState, useState } from "react";
import { saveArtists } from "../actions";
import { ActionBar, Avatar, FormError, Icon } from "../ui";
import SubmitButton from "../SubmitButton";

type Artist = { id: string; name: string; genre: string; image_url: string | null };

// Little ticket badge: you already have a ticket where this artist plays (title says which event).
const TicketBadge = ({ event, className = "" }: { event: string; className?: string }) => (
  <span title={`Ai bilet la ${event}`} className={`grid size-6 place-items-center rounded-full bg-sky text-black ${className}`}>
    <Icon name="ticket" className="size-3.5" /><span className="sr-only">Ai bilet la {event}</span>
  </span>
);

export default function ArtistPicker({ artists, picked, tickets }: { artists: Artist[]; picked: string[]; tickets: Record<string, string> }) {
  const [state, action] = useActionState(saveArtists, undefined);
  const [chosen, setChosen] = useState(new Set(picked));
  const [query, setQuery] = useState("");
  const toggle = (id: string) => setChosen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const n = chosen.size;
  // Artists you already have a ticket for come first, in their own group.
  const groups = [
    ...(Object.keys(tickets).length ? [["Ai deja bilet la ei", artists.filter(a => tickets[a.id])] as const] : []),
    ...[...new Set(artists.map(a => a.genre))].map(g => [g, artists.filter(a => a.genre === g && !tickets[a.id])] as const),
  ].filter(([, list]) => list.length);
  const q = query.trim().toLowerCase();
  const matches = q ? artists.filter(a => a.name.toLowerCase().includes(q) || a.genre.toLowerCase().includes(q)).slice(0, 6) : [];
  const pick = (id: string) => { toggle(id); setQuery(""); };
  return (
    <form action={action}>
      <div className="relative mb-2">
        <label className="flex h-12 items-center gap-2 rounded-full border-[1.5px] border-[#333] bg-card px-4 focus-within:border-pink">
          <Icon name="search" className="size-5 text-muted" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Caută artist sau gen…" aria-label="Caută artist"
            role="combobox" aria-expanded={matches.length > 0} aria-controls="artist-results" aria-autocomplete="list"
            onKeyDown={e => {
              if (e.key === "Enter") { e.preventDefault(); if (matches[0]) pick(matches[0].id); }
              if (e.key === "Escape") setQuery("");
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none focus-visible:outline-none" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Șterge căutarea" className="grid size-8 place-items-center text-muted"><Icon name="x" className="size-4" /></button>}
        </label>
        {q && (
          <ul id="artist-results" role="listbox" className="absolute inset-x-0 top-14 z-20 max-h-80 overflow-auto rounded-2xl border border-line bg-raised p-1.5 shadow-2xl animate-rise">
            {!matches.length && <li className="px-3 py-3 text-[13px] text-muted">Niciun artist găsit în lineup.</li>}
            {matches.map(a => (
              <li key={a.id} role="option" aria-selected={chosen.has(a.id)}>
                <button type="button" onClick={() => pick(a.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-card active:scale-[.99]">
                  <Avatar name={a.name} image={a.image_url} size="size-10" />
                  <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{a.name}</b><span className="text-xs text-muted">{a.genre}</span></span>
                  {tickets[a.id] && <TicketBadge event={tickets[a.id]} />}
                  <span className={`grid size-7 place-items-center rounded-full ${chosen.has(a.id) ? "bg-pink text-black" : "border border-[#555] text-muted"}`}>
                    <Icon name={chosen.has(a.id) ? "check" : "plus"} className="size-4" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {groups.map(([g, list]) => (
        <section key={g}>
          <h2 className="section-title first:mt-2">{g}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {list.map(a => (
              <label key={a.id} className="group relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-transparent px-1 py-2.5 text-center text-[12px] font-bold leading-tight transition active:scale-95 has-checked:border-pink has-checked:bg-[#2a1726] has-focus-visible:outline-2 has-focus-visible:outline-pink">
                <input type="checkbox" name="artist" value={a.id} checked={chosen.has(a.id)} onChange={() => toggle(a.id)} className="sr-only" />
                <span className="relative">
                  <Avatar name={a.name} image={a.image_url} size="size-[72px]" className="transition group-has-checked:ring-2 group-has-checked:ring-pink" />
                  {tickets[a.id] && <TicketBadge event={tickets[a.id]} className="absolute -top-1 -left-1" />}
                  <span className="absolute -right-1 -bottom-1 hidden size-6 animate-pop place-items-center rounded-full bg-pink text-black group-has-checked:grid"><Icon name="check" className="size-3.5" /></span>
                </span>
                {a.name}
              </label>
            ))}
          </div>
        </section>
      ))}
      <FormError state={state} />
      <ActionBar hint={
        <span className="inline-flex items-center gap-2">
          {[0, 1, 2].map(i => <span key={i} className={`size-2 rounded-full transition ${i < n ? "bg-pink" : "bg-line"}`} />)}
          <span>{n < 3 ? `Ai ales ${n} din minimum 3` : `${n} artiști aleși. Urmează: lineup-ul.`}</span>
        </span>
      }>
        <SubmitButton pendingLabel="Salvăm…" disabled={n < 3}>{n < 3 ? `Mai alege ${3 - n}` : "Continuă la lineup"}</SubmitButton>
      </ActionBar>
    </form>
  );
}
