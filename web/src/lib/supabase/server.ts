import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import type { Database } from "./types";

// The signed-in fan's client: only used to read who they are and to sign in anonymously.
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: list => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); }
        catch { /* server components can't set cookies; proxy.ts refreshes the session */ }
      },
    },
  });
}

// Service-role client: bypasses RLS. Server code only, after checking who the fan is.
export const supabaseAdmin = () =>
  createClient<Database>(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
