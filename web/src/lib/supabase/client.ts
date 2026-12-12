import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import type { Database } from "./types";

export const supabaseBrowser = () => createBrowserClient<Database>(SUPABASE_URL, SUPABASE_KEY);
