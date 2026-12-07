import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { urlSupabase } from "./config";

let cliente: SupabaseClient | null = null;

/** Cliente com a service role: ignora RLS. Nunca enviar para o navegador. */
export function db() {
  if (!cliente) {
    cliente = createClient(
      urlSupabase(),
      (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim(),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return cliente;
}
