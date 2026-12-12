"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { checkCrew } from "../../actions";

// While the fan waits: ask the server for an assignment round, then re-render with the result.
export default function WaitForCrew({ setId, seconds }: { setId: string; seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    let busy = false;
    const t = setInterval(async () => {
      if (busy) return;
      busy = true;
      try { await checkCrew(setId); router.refresh(); } finally { busy = false; }
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, setId, seconds]);
  return null;
}
