import "server-only";
import { redirect } from "next/navigation";
import { criarClienteSessao } from "./supabase/server";

function emailsAdmin() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Retorna o e-mail do administrador logado ou null. */
export async function obterAdmin(): Promise<string | null> {
  const supabase = await criarClienteSessao();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const permitidos = emailsAdmin();
  if (permitidos.length > 0 && !permitidos.includes(email)) return null;
  return email;
}

/** Para páginas e Server Actions: redireciona para o login se não for administrador. */
export async function exigirAdmin(): Promise<string> {
  const email = await obterAdmin();
  if (!email) redirect("/login");
  return email;
}
