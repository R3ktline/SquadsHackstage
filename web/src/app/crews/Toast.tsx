"use client";
import { useEffect, useState } from "react";

// A short message that slides in at the top and fades out by itself.
export default function Toast({ children, ms = 3500 }: { children: React.ReactNode; ms?: number }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    // Drop the ?param that triggered it, so a reload doesn't show it again.
    history.replaceState(null, "", location.pathname);
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return (
    <div role="status" className={`fixed inset-x-0 top-4 z-50 flex justify-center px-4 transition duration-500 ${shown ? "animate-rise" : "pointer-events-none -translate-y-4 opacity-0"}`}>
      <p className="flex items-center gap-2.5 rounded-full border border-pink/40 bg-raised px-4 py-2.5 text-[14px] font-medium shadow-[0_10px_30px_-10px_#ff93d980]">{children}</p>
    </div>
  );
}
