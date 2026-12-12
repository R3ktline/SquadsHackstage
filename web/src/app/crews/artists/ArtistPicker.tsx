"use client";
import { useActionState, useState } from "react";
import { saveArtists } from "../actions";
import { ActionBar, Avatar, FormError, Icon } from "../ui";
import SubmitButton from "../SubmitButton";

type Artist = { id: string; name: string; genre: string; image_url: string | null };

export default function ArtistPicker({ artists, picked }: { artists: Artist[]; picked: string[] }) {
  const [state, action] = useActionState(saveArtists, undefined);
  const [chosen, setChosen] = useState(new Set(picked));
  const toggle = (id: string) => setChosen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const n = chosen.size;
  const genres = [...new Set(artists.map(a => a.genre))];
  return (
    <form action={action}>
      {genres.map(g => (
        <section key={g}>
          <h2 className="section-title first:mt-2">{g}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {artists.filter(a => a.genre === g).map(a => (
              <label key={a.id} className="group relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-transparent px-1 py-2.5 text-center text-[12px] font-bold leading-tight transition active:scale-95 has-checked:border-pink has-checked:bg-[#2a1726] has-focus-visible:outline-2 has-focus-visible:outline-pink">
                <input type="checkbox" name="artist" value={a.id} checked={chosen.has(a.id)} onChange={() => toggle(a.id)} className="sr-only" />
                <span className="relative">
                  <Avatar name={a.name} image={a.image_url} size="size-[72px]" className="transition group-has-checked:ring-2 group-has-checked:ring-pink" />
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
