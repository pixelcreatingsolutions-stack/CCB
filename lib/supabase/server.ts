import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { chaveAnonSupabase, urlSupabase } from "./config";

/** Cliente com a sessão do usuário logado (usado só para autenticação do administrador). */
export async function criarClienteSessao() {
  const cookieStore = await cookies();
  return createServerClient(
    urlSupabase(),
    chaveAnonSupabase(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components não podem gravar cookies; o proxy renova a sessão.
          }
        },
      },
    },
  );
}
