"use server";

import { redirect } from "next/navigation";
import { obterAdmin } from "@/lib/auth";
import { criarClienteSessao } from "@/lib/supabase/server";

export async function entrarAction(_estado: string | null, formData: FormData): Promise<string | null> {
  const supabase = await criarClienteSessao();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("senha") ?? ""),
  });
  if (error) {
    if (error.code === "invalid_credentials") return "E-mail ou senha incorretos.";
    if (error.code === "email_not_confirmed") {
      return "E-mail não confirmado. No Supabase, recrie o usuário marcando \"Auto Confirm User\".";
    }
    return `Não foi possível entrar: ${error.message}`;
  }

  if (!(await obterAdmin())) {
    await supabase.auth.signOut();
    return "Este usuário não tem acesso de administrador.";
  }
  redirect("/admin/escala");
}
