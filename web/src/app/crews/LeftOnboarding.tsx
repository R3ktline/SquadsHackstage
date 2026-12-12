"use client";
import { useEffect } from "react";

// Rendered on the hub: the onboarding flow (profile → artists → lineup → set → chat) never passes through it, so
// reaching it means the fan left the flow and later screens shouldn't show step bars. Keyed to the user, so a demo
// reset (a new user on the same phone) gets the bars again. Read in getMe.
export default function LeftOnboarding({ userId }: { userId: string }) {
  useEffect(() => { document.cookie = `crews_hub=${userId}; path=/; max-age=31536000; samesite=lax`; }, [userId]);
  return null;
}
