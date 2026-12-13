"use client";
import { useActionState, useState } from "react";
import { saveArtists } from "../actions";
import { ActionBar, Avatar, FormError, Icon } from "../ui";
import SubmitButton from "../SubmitButton";

type Artist = { id: string; name: string; genre: string; image_url: string | null; event: string | null };

// Festival wordmarks from the official nibiru.net banners and key visuals (no dates, so every edition uses them):
// a square tile for the grid and, except Beach, Please!, the wide banner for the open festival.
// NIBIRU's own shows (Center Stage, Beer Garden) use the NIBIRU wordmark from the nibiru.net header.
const POSTERS: [RegExp, string][] = [[/galaxia/i, "galaxia"], [/k-pop/i, "kpop"], [/nebula/i, "nebula"], [/stardust/i, "stardust"], [/retrograde/i, "retrograde"], [/beach, please/i, "beachplease"], [/rock days/i, "rockdays"], [/nibiru/i, "nibiru"]];
const bannerOf = (event: string) => (img => img && !["beachplease", "nibiru"].includes(img[1]) ? `/app/assets/festivals/${img[1]}-banner.jpg` : undefined)(POSTERS.find(([re]) => re.test(event)));
const posterOf = (event: string) => (img => img && `/app/assets/festivals/${img[1]}.jpg`)(POSTERS.find(([re]) => re.test(event)));

// Ticket badge on a festival tile: you already have a ticket there (title says which).
const TicketBadge = ({ event, className = "" }: { event: string; className?: string }) => (
  <span title={`Ai bilet la ${event}`} className={`grid size-7 place-items-center rounded-full bg-sky text-black ${className}`}>
    <Icon name="ticket" className="size-3.5" /><span className="sr-only">Ai bilet la {event}</span>
  </span>
);
// Star on an artist: a headliner of a festival you have a ticket for.
const HeadlinerStar = ({ className = "" }: { className?: string }) => (
  <span title="Headliner" className={`grid size-6 place-items-center rounded-full bg-[#ffd268] text-black ${className}`}>
    <Icon name="star" className="size-3.5 fill-current" /><span className="sr-only">Headliner</span>
  </span>
);

// lineup: artists with a set this year (only these count towards the 3). The others played at past Beach, Please!
// and NIBIRU events: they count as wider taste. suggested: lineup artists in the genres of your Spotify artists.
export default function ArtistPicker({ artists, picked, tickets, headliners, lineup, suggested, fromProfile = false }: {
  artists: Artist[]; picked: string[]; tickets: Record<string, string>; headliners: string[]; lineup: string[]; suggested: string[]; fromProfile?: boolean;
}) {
  const [state, action] = useActionState(saveArtists, undefined);
  const [chosen, setChosen] = useState(new Set(picked));
  const [query, setQuery] = useState("");
  const toggle = (id: string) => setChosen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const inLineup = new Set(lineup), suggest = new Set(suggested);
  const n = [...chosen].filter(id => inLineup.has(id)).length;
  // Groups are festivals ("STARDUST 2027", "Beach, Please! 2024"). Past ones newest first.
  const year = (e: string) => Number(e.match(/\d{4}/)?.[0] ?? 0);
  const byEvent = (list: Artist[]) => [...new Set(list.map(a => a.event ?? "Alții"))]
    .sort((x, y) => year(y) - year(x) || x.localeCompare(y))
    .map(e => [e, list.filter(a => (a.event ?? "Alții") === e)] as const);
  const groups = [
    ["Recomandate pentru tine", artists.filter(a => suggest.has(a.id))] as const,
    // Festivals you hold a ticket for come first.
    ...byEvent(artists.filter(a => inLineup.has(a.id))).sort(([, x], [, y]) => +y.some(a => tickets[a.id]) - +x.some(a => tickets[a.id])),
  ].filter(([, list]) => list.length);
  const past = byEvent(artists.filter(a => !inLineup.has(a.id)));
  // A grid of festival tiles; tapping one shows only that festival's artists, with a way back to the grid.
  const [open, setOpen] = useState<string | null>(null);
  const shown = [...groups, ...past].find(([g]) => g === open);
  const [pastOpen, setPastOpen] = useState(() => past.some(([, l]) => l.some(a => picked.includes(a.id))));
  const tile = ([g, artists]: readonly [string, Artist[]]) => {
    const k = artists.filter(a => chosen.has(a.id)).length, img = posterOf(g);
    const faces = artists.filter(a => a.image_url).slice(0, 4);
    return (
      <button key={g} type="button" onClick={() => { setOpen(g); scrollTo({ top: 0 }); }}
        className={`relative aspect-square overflow-hidden rounded-3xl text-left ring-1 ring-line transition active:scale-95 ${img ? "" : "bg-[radial-gradient(circle_at_30%_20%,#5a2a55,#1c1020_70%)]"}`}>
        {img ? <img src={img} alt="" className="absolute inset-0 size-full object-cover" /> : faces.length > 0 && (
          <span className={`absolute inset-0 grid opacity-80 ${faces.length === 4 ? "grid-cols-2" : ""}`}>
            {(faces.length === 4 ? faces : faces.slice(0, 1)).map(a => <img key={a.id} src={a.image_url!} alt="" className="size-full min-h-0 object-cover" />)}
          </span>
        )}
        {/* The wordmark already names the festival, so the pill adds only the year (and the stage for NIBIRU shows). */}
        {img ? (
          <span className="absolute bottom-2.5 left-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[12px] font-bold text-white">
            <span className="sr-only">{g} </span><span aria-hidden>{/nibiru/i.test(g) ? g.replace(/^NIBIRU\s*/i, "") : g.match(/\d{4}/)?.[0] ?? g}</span>
          </span>
        ) : (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pt-8 pb-2.5 text-[14px] font-bold leading-tight text-white">{g}</span>
        )}
        {artists.some(a => tickets[a.id]) && <TicketBadge event={g} className="absolute top-2.5 left-3" />}
        {k > 0 && <span className="absolute top-2.5 right-3 rounded-full bg-pink px-2.5 py-0.5 text-[12px] font-bold text-black">{k}<span className="sr-only"> aleși</span></span>}
      </button>
    );
  };
  const card = (a: Artist) => (
    <label key={a.id} className="group relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-transparent px-1 py-2.5 text-center text-[12px] font-bold leading-tight transition active:scale-95 has-checked:border-pink has-checked:bg-[#2a1726] has-focus-visible:outline-2 has-focus-visible:outline-pink">
      <input type="checkbox" checked={chosen.has(a.id)} onChange={() => toggle(a.id)} className="sr-only" />
      <span className="relative">
        <Avatar name={a.name} image={a.image_url} size="size-[72px]" className="transition group-has-checked:ring-2 group-has-checked:ring-pink" />
        {headliners.includes(a.id) && <HeadlinerStar className="absolute -top-1 -left-1" />}
        <span className="absolute -right-1 -bottom-1 hidden size-6 animate-pop place-items-center rounded-full bg-pink text-black group-has-checked:grid"><Icon name="check" className="size-3.5" /></span>
      </span>
      {a.name}
    </label>
  );
  const q = query.trim().toLowerCase();
  const matches = q ? artists.filter(a => [a.name, a.genre, a.event ?? ""].some(t => t.toLowerCase().includes(q))).slice(0, 6) : [];
  const pick = (id: string) => { toggle(id); setQuery(""); };
  return (
    <form action={action}>
      <div className="relative mb-2">
        <label className="flex h-12 items-center gap-2 rounded-full border-[1.5px] border-[#333] bg-card px-4 focus-within:border-pink">
          <Icon name="search" className="size-5 text-muted" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Caută artist, gen sau festival…" aria-label="Caută artist"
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
            {!matches.length && <li className="px-3 py-3 text-[13px] text-muted">Niciun artist găsit.</li>}
            {matches.map(a => (
              <li key={a.id} role="option" aria-selected={chosen.has(a.id)}>
                <button type="button" onClick={() => pick(a.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-card active:scale-[.99]">
                  <Avatar name={a.name} image={a.image_url} size="size-10" />
                  <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{a.name}</b><span className="text-xs text-muted">{a.event ?? a.genre}</span></span>
                  {headliners.includes(a.id) && <HeadlinerStar />}
                  <span className={`grid size-7 place-items-center rounded-full ${chosen.has(a.id) ? "bg-pink text-black" : "border border-[#555] text-muted"}`}>
                    <Icon name={chosen.has(a.id) ? "check" : "plus"} className="size-4" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* Only the festival on screen renders checkboxes, so every pick is sent from here. */}
      {[...chosen].map(id => <input key={id} type="hidden" name="artist" value={id} />)}
      {shown ? (
        <section className="mt-3 animate-rise">
          <button type="button" onClick={() => setOpen(null)} className="mb-3 flex min-h-11 items-center gap-2 text-sm font-bold text-muted">
            <Icon name="arrow" className="size-4 rotate-180" /> Toate festivalurile
          </button>
          {bannerOf(shown[0]) ? <img src={bannerOf(shown[0])!} alt={shown[0]} className="mb-3 w-full rounded-2xl" />
            : posterOf(shown[0]) ? <img src={posterOf(shown[0])!} alt={shown[0]} className="mx-auto mb-3 w-1/2 rounded-3xl" />
            : <h2 className="section-title mt-0">{shown[0]}</h2>}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{shown[1].map(card)}</div>
        </section>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3">{groups.map(tile)}</div>
          {past.length > 0 && (
            <details open={pastOpen} onToggle={e => setPastOpen(e.currentTarget.open)} className="group/p mt-7">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
                <span className="flex-1">Din anii trecuți <span className="font-normal text-muted">· opțional</span></span>
                <Icon name="arrow" className="size-4 text-muted transition group-open/p:rotate-90" />
              </summary>
              <div className="grid grid-cols-2 gap-3 pt-1">{past.map(tile)}</div>
            </details>
          )}
        </>
      )}
      <FormError state={state} />
      <ActionBar hint={
        <span className="inline-flex items-center gap-2">
          {[0, 1, 2].map(i => <span key={i} className={`size-2 rounded-full transition ${i < n ? "bg-pink" : "bg-line"}`} />)}
          <span>{n < 3 ? `${n} din 3` : `${n} aleși`}</span>
        </span>
      }>
        {fromProfile && <input type="hidden" name="din" value="profil" />}
        <SubmitButton pendingLabel="Salvăm…" disabled={n < 3}>{n < 3 ? `Mai alege ${3 - n}` : fromProfile ? "Salvează" : "Continuă la lineup"}</SubmitButton>
      </ActionBar>
    </form>
  );
}
