"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkCrew } from "../../actions";

// While the fan waits: ask the server for an assignment round, then re-render with the result.
// The bar fills until the next round, so the wait never looks frozen.
export default function WaitForCrew({ setId, seconds }: { setId: string; seconds: number }) {
  const router = useRouter();
  const [round, setRound] = useState(1);
  useEffect(() => {
    let busy = false;
    const t = setInterval(async () => {
      if (busy) return;
      busy = true;
      try { await checkCrew(setId); router.refresh(); setRound(r => r + 1); } finally { busy = false; }
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, setId, seconds]);
  return (
    <div className="mt-5" aria-live="polite">
      <p className="mb-1.5 flex justify-between text-xs text-muted"><span>Runda {round} de potrivire</span><span>la fiecare {seconds} secunde</span></p>
      <div className="h-1 overflow-hidden rounded-full bg-line">
        <div key={round} className="h-full origin-left animate-[fill_linear_both] rounded-full bg-lilac" style={{ animationDuration: `${seconds}s` }} />
      </div>
    </div>
  );
}
