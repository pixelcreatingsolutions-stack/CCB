"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { atualizarEscala, escalasDoMes, listarPorteiros, publicarMes, salvarPorteiro } from "@/lib/dados";
import { formatarDataCurta, lerMes } from "@/lib/escala/datas";
import { gerarEscalaDoMes } from "@/lib/servicos";
import { criarClienteSessao } from "@/lib/supabase/server";

function mesDoForm(formData: FormData) {
  const mes = String(formData.get("mes") ?? "");
  if (!lerMes(mes)) throw new Error("Mês inválido");
  return mes;
}

export async function gerarEscalaAction(formData: FormData) {
  await exigirAdmin();
  const mes = mesDoForm(formData);
  await gerarEscalaDoMes(mes);
  revalidatePath("/admin/escala");
  revalidatePath("/escala");
  redirect(`/admin/escala?mes=${mes}&ok=gerada`);
}

export async function salvarAlteracoesAction(formData: FormData) {
  await exigirAdmin();
  const mes = mesDoForm(formData);
  const [escalas, porteiros] = await Promise.all([escalasDoMes(mes), listarPorteiros()]);

  const novas = escalas.map((e) => {
    const h = formData.get(`h_${e.id}`);
    const m = formData.get(`m_${e.id}`);
    return {
      ...e,
      novoHomemId: h === null ? e.homemId : String(h) || null,
      novaMulherId: m === null ? e.mulherId : String(m) || null,
    };
  });

  const nomes = new Map(porteiros.map((p) => [p.id, p.nome]));
  const usosPorDia = new Map<string, Set<string>>();
  const repetidos: string[] = [];
  for (const e of novas) {
    const dia = usosPorDia.get(e.data) ?? new Set<string>();
    for (const id of [e.novoHomemId, e.novaMulherId]) {
      if (!id) continue;
      if (dia.has(id)) repetidos.push(`${nomes.get(id) ?? "?"} em ${formatarDataCurta(e.data)}`);
      dia.add(id);
    }
    usosPorDia.set(e.data, dia);
  }
  if (repetidos.length > 0) {
    const erro = `Não salvo: a mesma pessoa não pode ser escalada duas vezes no mesmo dia (${[...new Set(repetidos)].join(", ")}).`;
    redirect(`/admin/escala?mes=${mes}&erro=${encodeURIComponent(erro)}`);
  }

  await Promise.all(
    novas
      .filter((e) => e.novoHomemId !== e.homemId || e.novaMulherId !== e.mulherId)
      .map((e) => atualizarEscala(e.id, e.novoHomemId, e.novaMulherId)),
  );

  revalidatePath("/admin/escala");
  revalidatePath("/escala");
  redirect(`/admin/escala?mes=${mes}&ok=salva`);
}

export async function publicarAction(formData: FormData) {
  await exigirAdmin();
  const mes = mesDoForm(formData);
  const publicar = formData.get("publicar") === "1";
  await publicarMes(mes, publicar);
  revalidatePath("/admin/escala");
  revalidatePath("/escala");
  redirect(`/admin/escala?mes=${mes}&ok=${publicar ? "publicada" : "despublicada"}`);
}

export async function salvarPorteiroAction(formData: FormData) {
  await exigirAdmin();
  const nome = String(formData.get("nome") ?? "").trim();
  const sexo = formData.get("sexo") === "F" ? "F" : "M";
  if (!nome) throw new Error("Informe o nome");

  await salvarPorteiro({
    id: String(formData.get("id") ?? "") || undefined,
    nome,
    sexo,
    telefone: String(formData.get("telefone") ?? "").trim() || null,
    apenasDomingo: formData.get("apenas_domingo") === "on",
    ativo: formData.get("ativo") === "on",
  });

  revalidatePath("/admin/porteiros");
  redirect("/admin/porteiros?ok=1");
}

export async function sairAction() {
  const supabase = await criarClienteSessao();
  await supabase.auth.signOut();
  redirect("/login");
}
