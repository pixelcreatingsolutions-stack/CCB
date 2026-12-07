import "server-only";
import { escalasEntre, listarPorteiros, marcarLembreteEnviado, mesPublicado } from "./dados";
import { hojeBrasilia, somarDias } from "./escala/datas";
import { textoLembrete } from "./mensagens";
import { enviarPush } from "./push";

export type RelatorioLembrete = {
  data: string;
  evento: string;
  porteiro: string;
  aparelhos: number;
};

/** Envia notificação push para quem está escalado amanhã (horário de Brasília). */
export async function enviarLembretesDeAmanha(agora: Date = new Date()) {
  const amanha = somarDias(hojeBrasilia(agora), 1);
  if (!(await mesPublicado(amanha.slice(0, 7)))) return { amanha, relatorio: [] as RelatorioLembrete[] };

  const [escalas, porteiros] = await Promise.all([escalasEntre(amanha, amanha), listarPorteiros()]);
  const porId = new Map(porteiros.map((p) => [p.id, p]));
  const relatorio: RelatorioLembrete[] = [];

  for (const escala of escalas.filter((e) => !e.lembreteEnviado)) {
    const pares: [string | null, string | null][] = [
      [escala.homemId, escala.mulherId],
      [escala.mulherId, escala.homemId],
    ];
    for (const [id, parceiroId] of pares) {
      const p = id ? porId.get(id) : undefined;
      if (!p || !p.ativo) continue;
      const parceiro = parceiroId ? (porId.get(parceiroId)?.nome ?? null) : null;

      const aparelhos = await enviarPush(p.id, {
        title: "Lembrete: escala de porteiro amanhã",
        body: textoLembrete(p.nome, escala, parceiro),
        url: "/escala",
      });
      relatorio.push({ data: escala.data, evento: escala.tipo, porteiro: p.nome, aparelhos });
    }
    await marcarLembreteEnviado(escala.id);
  }

  return { amanha, relatorio };
}
