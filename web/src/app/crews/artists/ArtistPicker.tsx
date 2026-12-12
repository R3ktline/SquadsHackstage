"use client";
import { useActionState, useState } from "react";
import { saveArtists } from "../actions";
import { Avatar, FormError } from "../ui";

type Artist = { id: string; name: string; genre: string; image_url: string | null };

export default function ArtistPicker({ artists, picked }: { artists: Artist[]; picked: string[] }) {
  const [state, action, pending] = useActionState(saveArtists, undefined);
  const [chosen, setChosen] = useState(new Set(picked));
  const toggle = (id: string) => setChosen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const n = chosen.size;
  return (
    <form action={action}>
      <div className="grid grid-cols-3 gap-2">
        {artists.map(a => (
          <label key={a.id} className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-transparent px-1 py-2.5 text-center text-[11.5px] font-bold leading-tight has-checked:border-pink has-checked:bg-[#2a1726]">
            <input type="checkbox" name="artist" value={a.id} checked={chosen.has(a.id)} onChange={() => toggle(a.id)} className="sr-only" />
            <Avatar name={a.name} image={a.image_url} size="size-[72px]" />
            {a.name}
            <span className="text-[10px] font-normal text-muted">{a.genre}</span>
          </label>
        ))}
      </div>
      <div className="sticky bottom-16 bg-linear-to-b from-transparent to-black to-35% pt-5 pb-2">
        <button className="btn" disabled={n < 3 || pending}>{n < 3 ? `Alege încă ${3 - n}` : `Continuă (${n} artiști)`}</button>
        <FormError state={state} />
      </div>
    </form>
  );
}
