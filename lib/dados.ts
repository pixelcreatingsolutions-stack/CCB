import "server-only";
import { db } from "./supabase/admin";
import { intervaloMes, lerMes, ordenarEventos } from "./escala/datas";
import type { Porteiro, Sexo, TipoEvento } from "./escala/tipos";

type LinhaPorteiro = {
  id: string;
  nome: string;
  sexo: Sexo;
  telefone: string | null;
  apenas_domingo: boolean;
  ativo: boolean;
};

function paraPorteiro(l: LinhaPorteiro): Porteiro {
  return {
    id: l.id,
    nome: l.nome,
    sexo: l.sexo,
    telefone: l.telefone,
    apenasDomingo: l.apenas_domingo,
    ativo: l.ativo,
  };
}

function falhar(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listarPorteiros(): Promise<Porteiro[]> {
  const { data, error } = await db().from("porteiros").select("*").order("sexo").order("nome");
  falhar(error);
  return (data as LinhaPorteiro[]).map(paraPorteiro);
}

export type EscalaDetalhada = {
  id: string;
  eventoId: string;
  data: string;
  tipo: TipoEvento;
  homemId: string | null;
  mulherId: string | null;
  lembreteEnviado: boolean;
};

type LinhaEscala = {
  id: string;
  homem_id: string | null;
  mulher_id: string | null;
  lembrete_enviado: boolean;
  eventos: { id: string; data: string; tipo: TipoEvento };
};

function paraEscala(l: LinhaEscala): EscalaDetalhada {
  return {
    id: l.id,
    eventoId: l.eventos.id,
    data: l.eventos.data,
    tipo: l.eventos.tipo,
    homemId: l.homem_id,
    mulherId: l.mulher_id,
    lembreteEnviado: l.lembrete_enviado,
  };
}

const SELECT_ESCALA = "id, homem_id, mulher_id, lembrete_enviado, eventos!inner(id, data, tipo)";

export async function escalasEntre(inicio: string, fim: string): Promise<EscalaDetalhada[]> {
  const { data, error } = await db()
    .from("escalas")
    .select(SELECT_ESCALA)
    .gte("eventos.data", inicio)
    .lte("eventos.data", fim);
  falhar(error);
  return ordenarEventos((data as unknown as LinhaEscala[]).map(paraEscala));
}

export async function escalasDoMes(mes: string): Promise<EscalaDetalhada[]> {
  const p = lerMes(mes);
  if (!p) return [];
  const { inicio, fim } = intervaloMes(p.ano, p.mes);
  return escalasEntre(inicio, fim);
}

export async function mesPublicado(mes: string): Promise<boolean> {
  const { data, error } = await db().from("publicacoes").select("mes").eq("mes", mes).maybeSingle();
  falhar(error);
  return Boolean(data);
}

export async function lerConfig<T>(chave: string, padrao: T): Promise<T> {
  const { data, error } = await db().from("config").select("valor").eq("chave", chave).maybeSingle();
  falhar(error);
  return (data?.valor as T) ?? padrao;
}

/** Substitui todos os eventos/escalas do mês pelos informados. */
export async function salvarMes(
  mes: string,
  alocacoes: { data: string; tipo: TipoEvento; homemId: string | null; mulherId: string | null }[],
) {
  const p = lerMes(mes);
  if (!p) throw new Error("Mês inválido");
  const { inicio, fim } = intervaloMes(p.ano, p.mes);
  const cliente = db();

  falhar((await cliente.from("eventos").delete().gte("data", inicio).lte("data", fim)).error);
  falhar((await cliente.from("publicacoes").delete().eq("mes", mes)).error);
  if (alocacoes.length === 0) return;

  const { data: eventos, error } = await cliente
    .from("eventos")
    .insert(alocacoes.map((a) => ({ data: a.data, tipo: a.tipo })))
    .select("id, data, tipo");
  falhar(error);

  const idPorChave = new Map(
    (eventos as { id: string; data: string; tipo: string }[]).map((e) => [`${e.data}|${e.tipo}`, e.id]),
  );
  falhar(
    (
      await cliente.from("escalas").insert(
        alocacoes.map((a) => ({
          evento_id: idPorChave.get(`${a.data}|${a.tipo}`),
          homem_id: a.homemId,
          mulher_id: a.mulherId,
        })),
      )
    ).error,
  );
}

export async function atualizarEscala(id: string, homemId: string | null, mulherId: string | null) {
  falhar(
    (await db().from("escalas").update({ homem_id: homemId, mulher_id: mulherId }).eq("id", id)).error,
  );
}

export async function publicarMes(mes: string, publicar: boolean) {
  const cliente = db();
  if (publicar) {
    falhar((await cliente.from("publicacoes").upsert({ mes })).error);
  } else {
    falhar((await cliente.from("publicacoes").delete().eq("mes", mes)).error);
  }
}

export async function marcarLembreteEnviado(id: string) {
  falhar((await db().from("escalas").update({ lembrete_enviado: true }).eq("id", id)).error);
}

export async function salvarPorteiro(dados: {
  id?: string;
  nome: string;
  sexo: Sexo;
  telefone: string | null;
  apenasDomingo: boolean;
  ativo: boolean;
}) {
  const linha = {
    nome: dados.nome,
    sexo: dados.sexo,
    telefone: dados.telefone,
    apenas_domingo: dados.apenasDomingo,
    ativo: dados.ativo,
  };
  const cliente = db();
  const { error } = dados.id
    ? await cliente.from("porteiros").update(linha).eq("id", dados.id)
    : await cliente.from("porteiros").insert(linha);
  falhar(error);
}

export type InscricaoPush = { id: string; endpoint: string; p256dh: string; auth: string };

export async function inscricoesPush(porteiroId: string): Promise<InscricaoPush[]> {
  const { data, error } = await db()
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("porteiro_id", porteiroId);
  falhar(error);
  return data as InscricaoPush[];
}

export async function salvarInscricaoPush(porteiroId: string, endpoint: string, p256dh: string, auth: string) {
  falhar(
    (
      await db()
        .from("push_subscriptions")
        .upsert({ porteiro_id: porteiroId, endpoint, p256dh, auth }, { onConflict: "endpoint" })
    ).error,
  );
}

export async function removerInscricaoPush(endpoint: string) {
  falhar((await db().from("push_subscriptions").delete().eq("endpoint", endpoint)).error);
}
