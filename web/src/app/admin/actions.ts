"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase/server";

// Removes everyone who signed up live (and their crews, messages, reports), frees their tickets, keeps the seed.
// Server actions can be posted to from any route, so the password is checked here, not only in the proxy.
export async function resetDemo() {
  if (!isAdmin((await headers()).get("authorization"))) throw new Error("Unauthorized");
  const { error } = await supabaseAdmin().rpc("reset_demo");
  if (error) throw error;
  revalidatePath("/", "layout");
}
