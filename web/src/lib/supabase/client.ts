import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import type { Database } from "./types";

// NEXT_PUBLIC_SUPABASE_BROWSER_URL: phone testing over https, where an http Supabase is blocked as mixed content (see next.config rewrites).
export const supabaseBrowser = () => createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_BROWSER_URL || SUPABASE_URL, SUPABASE_KEY);
