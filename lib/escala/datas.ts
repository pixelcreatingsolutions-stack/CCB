import { ORDEM_TIPO, type Evento } from "./tipos";

const FUSO = "America/Sao_Paulo";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function formatarISO(ano: number, mes: number, dia: number) {
  return `${ano}-${pad(mes)}-${pad(dia)}`;
}

/** Mês no formato YYYY-MM -> { ano, mes } (mes de 1 a 12). */
export function lerMes(valor: string | undefined | null): { ano: number; mes: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(valor ?? "");
  if (!m) return null;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  if (mes < 1 || mes > 12) return null;
  return { ano, mes };
}

export function chaveMes(ano: number, mes: number) {
  return `${ano}-${pad(mes)}`;
}

export function intervaloMes(ano: number, mes: number) {
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return { inicio: formatarISO(ano, mes, 1), fim: formatarISO(ano, mes, ultimoDia) };
}

/** Data de hoje (YYYY-MM-DD) no horário de Brasília. */
export function hojeBrasilia(agora: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(agora);
}

export function somarDias(dataISO: string, dias: number) {
  const [a, m, d] = dataISO.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return formatarISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function mesAtualBrasilia(agora: Date = new Date()) {
  return hojeBrasilia(agora).slice(0, 7);
}

export function proximoMes(chave: string, delta = 1) {
  const p = lerMes(chave)!;
  const dt = new Date(Date.UTC(p.ano, p.mes - 1 + delta, 1));
  return chaveMes(dt.getUTCFullYear(), dt.getUTCMonth() + 1);
}

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "qui 03/12" */
export function formatarDataCurta(dataISO: string) {
  const [a, m, d] = dataISO.split("-").map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return `${DIAS_SEMANA[dia]} ${pad(d)}/${pad(m)}`;
}

/** "dezembro de 2026" */
export function formatarMesExtenso(chave: string) {
  const p = lerMes(chave);
  if (!p) return chave;
  return `${MESES[p.mes - 1]} de ${p.ano}`;
}

/** Todos os eventos do mês: quintas à noite, domingos manhã/noite e ensaio no primeiro domingo. */
export function eventosDoMes(ano: number, mes: number): Evento[] {
  const eventos: Evento[] = [];
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  let primeiroDomingo = true;

  for (let dia = 1; dia <= ultimoDia; dia++) {
    const semana = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
    const data = formatarISO(ano, mes, dia);
    if (semana === 4) {
      eventos.push({ data, tipo: "quinta_noite" });
    } else if (semana === 0) {
      eventos.push({ data, tipo: "domingo_manha" });
      if (primeiroDomingo) {
        eventos.push({ data, tipo: "ensaio" });
        primeiroDomingo = false;
      }
      eventos.push({ data, tipo: "domingo_noite" });
    }
  }
  return ordenarEventos(eventos);
}

export function ordenarEventos<T extends Evento>(eventos: T[]): T[] {
  return [...eventos].sort(
    (a, b) => a.data.localeCompare(b.data) || ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo],
  );
}
