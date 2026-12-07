import "server-only";
import { escalasDoMes, lerConfig, listarPorteiros, salvarMes } from "./dados";
import { lerMes, proximoMes } from "./escala/datas";
import { contarEscalas, gerarEscala } from "./escala/gerar";

/** Gera (ou regera) a escala do mês como rascunho, continuando o rodízio do mês anterior. */
export async function gerarEscalaDoMes(mes: string) {
  const p = lerMes(mes);
  if (!p) throw new Error("Mês inválido");

  const [porteiros, pares, nomeEnsaio, anterior] = await Promise.all([
    listarPorteiros(),
    lerConfig<[string, string][]>("pares_preferenciais", []),
    lerConfig<string | null>("mulher_ensaio", null),
    escalasDoMes(proximoMes(mes, -1)),
  ]);

  const idPorNome = new Map(porteiros.map((x) => [x.nome.toLowerCase(), x.id]));
  const paresPreferenciais = pares
    .map(([h, m]) => [idPorNome.get(h.toLowerCase()), idPorNome.get(m.toLowerCase())])
    .filter((par): par is [string, string] => Boolean(par[0] && par[1]));

  // A carga do mês anterior entra só como desempate (escala reduzida), para não punir ninguém demais.
  const contagemAnterior = contarEscalas(anterior);
  const contagemInicial = Object.fromEntries(
    Object.entries(contagemAnterior).map(([id, n]) => [id, n / 100]),
  );

  const alocacoes = gerarEscala({
    ano: p.ano,
    mes: p.mes,
    porteiros,
    paresPreferenciais,
    mulherEnsaioId: nomeEnsaio ? idPorNome.get(nomeEnsaio.toLowerCase()) : null,
    contagemInicial,
  });

  await salvarMes(mes, alocacoes);
  return alocacoes;
}
