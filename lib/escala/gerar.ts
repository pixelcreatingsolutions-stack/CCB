import { eventosDoMes } from "./datas";
import type { Alocacao, Evento, Porteiro } from "./tipos";

export type OpcoesGeracao = {
  ano: number;
  mes: number; // 1 a 12
  porteiros: Porteiro[];
  /** Pares [homemId, mulherId] que devem ficar juntos sempre que possível. */
  paresPreferenciais?: [string, string][];
  /** Mulher fixa dos ensaios. */
  mulherEnsaioId?: string | null;
  /** Escalas já feitas (ex.: mês anterior), para continuar o rodízio de forma justa. */
  contagemInicial?: Record<string, number>;
};

const PESO_SEGUIDO = 3;
const BONUS_PAR = 1.5;
const PENALIDADE_PAR_SEPARADO = 0.75;

export function homensElegiveis(evento: Evento, porteiros: Porteiro[]) {
  return porteiros.filter(
    (p) => p.ativo && p.sexo === "M" && (evento.tipo !== "quinta_noite" || !p.apenasDomingo),
  );
}

export function mulheresElegiveis(evento: Evento, porteiros: Porteiro[], mulherEnsaioId?: string | null) {
  const mulheres = porteiros.filter((p) => p.ativo && p.sexo === "F");
  if (evento.tipo === "ensaio" && mulherEnsaioId) {
    const fixa = mulheres.filter((p) => p.id === mulherEnsaioId);
    if (fixa.length > 0) return fixa;
  }
  return mulheres.filter((p) => evento.tipo !== "quinta_noite" || !p.apenasDomingo);
}

/** Gera a escala do mês: um homem e uma mulher por evento, equilibrando a carga. */
export function gerarEscala(opcoes: OpcoesGeracao): Alocacao[] {
  const { ano, mes, porteiros, paresPreferenciais = [], mulherEnsaioId, contagemInicial = {} } = opcoes;

  const parceiroPreferido = new Map<string, string>();
  for (const [h, m] of paresPreferenciais) {
    parceiroPreferido.set(h, m);
    parceiroPreferido.set(m, h);
  }

  const carga = new Map<string, number>(porteiros.map((p) => [p.id, contagemInicial[p.id] ?? 0]));
  const ultimoUso = new Map<string, number>();
  const usadosNoDia = new Map<string, Set<string>>();
  const ordemNome = new Map(porteiros.map((p) => [p.id, p.nome]));

  // Ensaios primeiro: a mulher é fixa, então o homem do ensaio é o mais restrito do dia.
  const eventos = eventosDoMes(ano, mes);
  const ordemProcessamento = eventos
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.data.localeCompare(b.e.data) || prioridade(a.e) - prioridade(b.e) || a.i - b.i);

  const resultado = new Map<number, Alocacao>();

  for (const { e: evento, i: indice } of ordemProcessamento) {
    const doDia = usadosNoDia.get(evento.data) ?? new Set<string>();
    // Ninguém pode servir duas vezes no mesmo dia; sem candidato, a vaga fica vazia.
    const homens = homensElegiveis(evento, porteiros).filter((p) => !doDia.has(p.id));
    const mulheres = mulheresElegiveis(evento, porteiros, mulherEnsaioId).filter((p) => !doDia.has(p.id));

    const custoIndividual = (id: string) =>
      (carga.get(id) ?? 0) + (ultimoUso.get(id) === indice - 1 ? PESO_SEGUIDO : 0);

    const disponivel = (id: string, lista: Porteiro[]) => lista.some((p) => p.id === id);

    let melhor: { h: string | null; m: string | null; custo: number; desempate: string } | null = null;
    const opcoesH = homens.length > 0 ? homens.map((p) => p.id) : [null];
    const opcoesM = mulheres.length > 0 ? mulheres.map((p) => p.id) : [null];

    for (const h of opcoesH) {
      for (const m of opcoesM) {
        let custo = (h ? custoIndividual(h) : 0) + (m ? custoIndividual(m) : 0);
        if (h && m) {
          if (parceiroPreferido.get(h) === m) {
            custo -= BONUS_PAR;
          } else {
            const ph = parceiroPreferido.get(h);
            const pm = parceiroPreferido.get(m);
            if (ph && disponivel(ph, mulheres)) custo += PENALIDADE_PAR_SEPARADO;
            if (pm && disponivel(pm, homens)) custo += PENALIDADE_PAR_SEPARADO;
          }
        }
        const desempate = [
          String((ultimoUso.get(h ?? "") ?? -1) + 1).padStart(4, "0"),
          String((ultimoUso.get(m ?? "") ?? -1) + 1).padStart(4, "0"),
          ordemNome.get(h ?? "") ?? "",
          ordemNome.get(m ?? "") ?? "",
        ].join("|");
        if (
          !melhor ||
          custo < melhor.custo - 1e-9 ||
          (Math.abs(custo - melhor.custo) < 1e-9 && desempate < melhor.desempate)
        ) {
          melhor = { h, m, custo, desempate };
        }
      }
    }

    const escolha = melhor!;
    for (const id of [escolha.h, escolha.m]) {
      if (!id) continue;
      carga.set(id, (carga.get(id) ?? 0) + 1);
      ultimoUso.set(id, indice);
      doDia.add(id);
    }
    usadosNoDia.set(evento.data, doDia);
    resultado.set(indice, { ...evento, homemId: escolha.h, mulherId: escolha.m });
  }

  return eventos.map((_, i) => resultado.get(i)!);
}

function prioridade(e: Evento) {
  return e.tipo === "ensaio" ? 0 : 1;
}

/** Conta quantas vezes cada porteiro aparece nas alocações. */
export function contarEscalas(alocacoes: Pick<Alocacao, "homemId" | "mulherId">[]) {
  const contagem: Record<string, number> = {};
  for (const a of alocacoes) {
    for (const id of [a.homemId, a.mulherId]) {
      if (id) contagem[id] = (contagem[id] ?? 0) + 1;
    }
  }
  return contagem;
}
