"use server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";

// Removes everyone who signed up live (and their crews, messages, reports), frees their tickets, keeps the seed.
// Runs under /admin, so the proxy's password check applies to this action too.
export async function resetDemo() {
  const { error } = await supabaseAdmin().rpc("reset_demo");
  if (error) throw error;
  revalidatePath("/", "layout");
}
