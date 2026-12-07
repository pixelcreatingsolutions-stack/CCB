"use server";

import { redirect } from "next/navigation";
import { obterAdmin } from "@/lib/auth";
import { criarClienteSessao } from "@/lib/supabase/server";

export async function entrarAction(_estado: string | null, formData: FormData): Promise<string | null> {
  const supabase = await criarClienteSessao();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("senha") ?? ""),
  });
  if (error) return "E-mail ou senha inválidos.";

  if (!(await obterAdmin())) {
    await supabase.auth.signOut();
    return "Este usuário não tem acesso de administrador.";
  }
  redirect("/admin/escala");
}
