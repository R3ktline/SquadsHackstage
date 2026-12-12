import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/crews";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";

// Demo presets in the NIBIRU app mock call this before switching: this phone's live fan is removed (their ticket is
// free again) and signed out. Seed fans are never touched; other phones keep their sessions.
export async function POST() {
  const id = await getAuthUserId();
  if (id) {
    const db = supabaseAdmin();
    await db.from("users").delete().eq("id", id).eq("is_seed", false);
    await (await supabaseServer()).auth.signOut();
    await db.auth.admin.deleteUser(id);
  }
  return new NextResponse(null, { status: 204 });
}
