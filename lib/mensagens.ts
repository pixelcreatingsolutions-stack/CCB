import { formatarDataCurta, formatarMesExtenso } from "./escala/datas";
import { NOMES_TIPO, type Porteiro, type TipoEvento } from "./escala/tipos";

type EscalaParaMensagem = {
  data: string;
  tipo: TipoEvento;
  homemId: string | null;
  mulherId: string | null;
};

export function urlApp() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
}

/** Mantém só dígitos e garante o código do Brasil (55). */
export function normalizarTelefone(telefone: string | null | undefined): string | null {
  const digitos = (telefone ?? "").replace(/\D/g, "");
  if (digitos.length < 10) return null;
  return digitos.startsWith("55") && digitos.length >= 12 ? digitos : `55${digitos}`;
}

/** Link que abre o WhatsApp com a mensagem pronta; sem telefone, o usuário escolhe o contato ou grupo. */
export function linkWhatsApp(telefone: string | null, texto: string) {
  const numero = telefone ? normalizarTelefone(telefone) : "";
  return `https://wa.me/${numero ?? ""}?text=${encodeURIComponent(texto)}`;
}

function linkEscala(mes: string) {
  return urlApp() ? `\n\nEscala completa: ${urlApp()}/escala?mes=${mes}` : "";
}

/** Mensagem individual com as escalas do porteiro no mês. */
export function textoEscalaPorteiro(
  porteiro: Porteiro,
  mes: string,
  escalas: EscalaParaMensagem[],
  nomes: Map<string, string>,
) {
  const minhas = escalas.filter((e) => e.homemId === porteiro.id || e.mulherId === porteiro.id);
  const linhas = minhas.map((e) => {
    const parceiroId = e.homemId === porteiro.id ? e.mulherId : e.homemId;
    const parceiro = parceiroId ? nomes.get(parceiroId) : null;
    return `• ${formatarDataCurta(e.data)}: ${NOMES_TIPO[e.tipo]}${parceiro ? ` (com ${parceiro})` : ""}`;
  });
  const corpo = linhas.length > 0 ? linhas.join("\n") : "Você não está escalado(a) neste mês.";
  return `Olá ${porteiro.nome}! Sua escala de porteiro de ${formatarMesExtenso(mes)}:\n\n${corpo}${linkEscala(mes)}`;
}

/** Tabela completa do mês, para enviar a um grupo. */
export function textoEscalaCompleta(mes: string, escalas: EscalaParaMensagem[], nomes: Map<string, string>) {
  const nome = (id: string | null) => (id ? (nomes.get(id) ?? "-") : "-");
  const linhas = escalas.map(
    (e) => `• ${formatarDataCurta(e.data)}: ${NOMES_TIPO[e.tipo]}: ${nome(e.homemId)} e ${nome(e.mulherId)}`,
  );
  return `*Escala de porteiros: ${formatarMesExtenso(mes)}*\n\n${linhas.join("\n")}${linkEscala(mes)}`;
}

export function textoLembrete(nome: string, escala: EscalaParaMensagem, parceiro: string | null) {
  return `Olá ${nome}, amanhã (${formatarDataCurta(escala.data)}) você está escalado(a) como porteiro no ${NOMES_TIPO[escala.tipo]} com ${parceiro ?? "a equipe"}.`;
}
