"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkCrew } from "../../actions";

// While the fan waits (on the set screen, the hub or the lineup): ask the server for an assignment round
// for each set they wait at, then re-render with the result. The bar fills until the next round.
export default function WaitForCrew({ setIds, seconds = 4, bar = false }: { setIds: string[]; seconds?: number; bar?: boolean }) {
  const router = useRouter();
  const [round, setRound] = useState(1);
  const [slow, setSlow] = useState(false);
  const key = setIds.join();
  useEffect(() => {
    if (!key) return;
    let busy = false;
    const t = setInterval(async () => {
      if (busy) return;
      busy = true;
      try { for (const id of key.split(",")) await checkCrew(id); router.refresh(); setRound(r => r + 1); } finally { busy = false; }
    }, seconds * 1000);
    const s = setTimeout(() => setSlow(true), 10_000);
    return () => { clearInterval(t); clearTimeout(s); };
  }, [router, key, seconds]);
  if (!bar) return null;
  return (
    <div className="mt-5" aria-live="polite">
      <p className="mb-2 text-center text-[13px] text-[#c8c8c8]">{slow ? "Așteptăm să mai vină fani potriviți cu tine…" : "Te potrivim cu cineva…"}</p>
      <div className="h-1 overflow-hidden rounded-full bg-line">
        <div key={round} className="h-full origin-left animate-[fill_linear_both] rounded-full bg-lilac" style={{ animationDuration: `${seconds}s` }} />
      </div>
    </div>
  );
}
