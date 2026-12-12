"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-renders the server page every few seconds, e.g. while a fan waits to be assigned to a crew.
export default function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
