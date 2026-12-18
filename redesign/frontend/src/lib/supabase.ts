import { createClient } from "@supabase/supabase-js";

// Browser client: logs in and keeps the session (refreshes the token itself).
// Tables are never read from here; all data goes through the FastAPI backend.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
