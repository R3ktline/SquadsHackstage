"use client";
import { useState } from "react";
import { Icon, plain } from "../ui";

// Filters the server-rendered rows with one CSS rule: rows carry data-search, headings data-hide-on-search.
export default function SetSearch() {
  const [query, setQuery] = useState("");
  const q = plain(query.trim());
  return (
    <>
      {q && <style>{`li[data-search]:not([data-search*=${JSON.stringify(q)}]),[data-hide-on-search]{display:none}`}</style>}
      <label className="mb-4 flex h-12 items-center gap-2 rounded-full border-[1.5px] border-[#333] bg-card px-4 focus-within:border-pink">
        <Icon name="search" className="size-5 text-muted" />
        <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Escape" && setQuery("")}
          placeholder="Caută artist, eveniment, scenă sau zi…" aria-label="Caută set" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none focus-visible:outline-none" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Șterge căutarea" className="grid size-8 place-items-center text-muted"><Icon name="x" className="size-4" /></button>}
      </label>
    </>
  );
}
