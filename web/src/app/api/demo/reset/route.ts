import { NextResponse } from "next/server";
import { removeLiveFan } from "@/lib/crews";

// Demo presets in the NIBIRU app mock call this before switching: this phone's live fan is removed (their ticket is
// free again) and signed out. Seed fans are never touched; other phones keep their sessions.
export async function POST() {
  await removeLiveFan();
  return new NextResponse(null, { status: 204 });
}
