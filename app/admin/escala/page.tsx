import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { escalasDoMes, lerConfig, listarPorteiros, mesPublicado, type EscalaDetalhada } from "@/lib/dados";
import { formatarDataCurta, formatarMesExtenso, lerMes, mesAtualBrasilia, proximoMes } from "@/lib/escala/datas";
import { contarEscalas, homensElegiveis, mulheresElegiveis } from "@/lib/escala/gerar";
import { NOMES_TIPO, type Porteiro } from "@/lib/escala/tipos";
import { linkWhatsApp, normalizarTelefone, textoEscalaCompleta, textoEscalaPorteiro } from "@/lib/mensagens";
import { gerarEscalaAction, publicarAction, salvarAlteracoesAction } from "../actions";
import { EnvioWhatsApp } from "./envio-whatsapp";

export const metadata: Metadata = { title: "Escala | Escala de Porteiros" };

const MENSAGENS_OK: Record<string, string> = {
  gerada: "Escala gerada como rascunho. Revise e publique.",
  salva: "Alterações salvas.",
  publicada: "Escala publicada.",
  despublicada: "Escala voltou para rascunho.",
};

export default function PaginaEscalaAdmin({ searchParams }: PageProps<"/admin/escala">) {
  return (
    <Suspense fallback={<p>Carregando...</p>}>
      <ConteudoEscala searchParams={searchParams} />
    </Suspense>
  );
}

async function ConteudoEscala({ searchParams }: { searchParams: PageProps<"/admin/escala">["searchParams"] }) {
  await exigirAdmin();
  const params = await searchParams;
  const mesParam = typeof params.mes === "string" ? params.mes : undefined;
  const mes = lerMes(mesParam) ? mesParam! : mesAtualBrasilia();
  const ok = typeof params.ok === "string" ? MENSAGENS_OK[params.ok] : undefined;
  const erro = typeof params.erro === "string" ? params.erro : undefined;

  const [porteiros, escalas, publicado, nomeEnsaio] = await Promise.all([
    listarPorteiros(),
    escalasDoMes(mes),
    mesPublicado(mes),
    lerConfig<string | null>("mulher_ensaio", null),
  ]);
  const nomes = new Map(porteiros.map((p) => [p.id, p.nome]));
  const avisos = calcularAvisos(escalas, porteiros, nomeEnsaio);

  return (
    <>
      <div className="cabecalho-mes">
        <Link href={`/admin/escala?mes=${proximoMes(mes, -1)}`} className="botao secundario">
          &larr; Anterior
        </Link>
        <h1>Escala de {formatarMesExtenso(mes)}</h1>
        <Link href={`/admin/escala?mes=${proximoMes(mes, 1)}`} className="botao secundario">
          Próximo &rarr;
        </Link>
      </div>

      {ok && <p className="sucesso">{ok}</p>}
      {erro && <p className="erro">{erro}</p>}

      {escalas.length === 0 ? (
        <div className="cartao">
          <p>Ainda não há escala para este mês.</p>
          <form action={gerarEscalaAction}>
            <input type="hidden" name="mes" value={mes} />
            <button type="submit">Gerar escala automaticamente</button>
          </form>
        </div>
      ) : (
        <>
          <p>
            Situação:{" "}
            <span className={publicado ? "selo publicado" : "selo rascunho"}>
              {publicado ? "Publicada" : "Rascunho"}
            </span>
          </p>

          <form action={salvarAlteracoesAction}>
            <input type="hidden" name="mes" value={mes} />
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Culto</th>
                    <th>Homem</th>
                    <th>Mulher</th>
                    <th>Lembrete</th>
                  </tr>
                </thead>
                <tbody>
                  {escalas.map((e) => (
                    <tr key={e.id} className={avisos.has(e.id) ? "com-aviso" : undefined}>
                      <td>{formatarDataCurta(e.data)}</td>
                      <td>
                        {NOMES_TIPO[e.tipo]}
                        {avisos.get(e.id)?.map((a) => (
                          <small key={a} className="aviso">
                            {a}
                          </small>
                        ))}
                      </td>
                      <td>
                        <SeletorPorteiro
                          nome={`h_${e.id}`}
                          valor={e.homemId}
                          opcoes={homensElegiveis(e, porteiros)}
                          nomes={nomes}
                        />
                      </td>
                      <td>
                        <SeletorPorteiro
                          nome={`m_${e.id}`}
                          valor={e.mulherId}
                          opcoes={mulheresElegiveis(e, porteiros, null)}
                          nomes={nomes}
                        />
                      </td>
                      <td>{e.lembreteEnviado ? "Enviado" : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="acoes">
              <button type="submit">Salvar alterações</button>
            </div>
          </form>

          <div className="acoes">
            <form action={publicarAction}>
              <input type="hidden" name="mes" value={mes} />
              <input type="hidden" name="publicar" value={publicado ? "0" : "1"} />
              <button type="submit" className={publicado ? "secundario" : undefined}>
                {publicado ? "Voltar para rascunho" : "Publicar escala"}
              </button>
            </form>
            <form action={gerarEscalaAction}>
              <input type="hidden" name="mes" value={mes} />
              <button type="submit" className="perigo">
                Gerar novamente (substitui a atual)
              </button>
            </form>
          </div>

          <h2>Quantidade de escalas no mês</h2>
          <ResumoCarga escalas={escalas} porteiros={porteiros} />

          <h2>Enviar pelo WhatsApp</h2>
          {!publicado && <p className="dica">Publique a escala antes de enviar para os porteiros.</p>}
          <EnvioWhatsApp
            habilitado={publicado}
            linkGrupo={linkWhatsApp(null, textoEscalaCompleta(mes, escalas, nomes))}
            porteiros={porteiros
              .filter((p) => p.ativo)
              .map((p) => ({
                id: p.id,
                nome: p.nome,
                link: normalizarTelefone(p.telefone)
                  ? linkWhatsApp(p.telefone, textoEscalaPorteiro(p, mes, escalas, nomes))
                  : null,
              }))}
          />
        </>
      )}
    </>
  );
}

function SeletorPorteiro({
  nome,
  valor,
  opcoes,
  nomes,
}: {
  nome: string;
  valor: string | null;
  opcoes: Porteiro[];
  nomes: Map<string, string>;
}) {
  const ids = opcoes.map((p) => p.id);
  if (valor && !ids.includes(valor)) ids.unshift(valor);
  return (
    <select name={nome} defaultValue={valor ?? ""} aria-label={nome}>
      <option value="">(ninguém)</option>
      {ids.map((id) => (
        <option key={id} value={id}>
          {nomes.get(id) ?? "?"}
        </option>
      ))}
    </select>
  );
}

function ResumoCarga({ escalas, porteiros }: { escalas: EscalaDetalhada[]; porteiros: Porteiro[] }) {
  const contagem = contarEscalas(escalas);
  return (
    <ul className="resumo">
      {porteiros
        .filter((p) => p.ativo)
        .map((p) => (
          <li key={p.id}>
            {p.nome}: <strong>{contagem[p.id] ?? 0}</strong>
          </li>
        ))}
    </ul>
  );
}

function calcularAvisos(escalas: EscalaDetalhada[], porteiros: Porteiro[], nomeEnsaio: string | null) {
  const porId = new Map(porteiros.map((p) => [p.id, p]));
  const avisos = new Map<string, string[]>();
  const adicionar = (id: string, texto: string) => avisos.set(id, [...(avisos.get(id) ?? []), texto]);

  const usosPorDia = new Map<string, Map<string, number>>();
  for (const e of escalas) {
    const dia = usosPorDia.get(e.data) ?? new Map<string, number>();
    for (const id of [e.homemId, e.mulherId]) if (id) dia.set(id, (dia.get(id) ?? 0) + 1);
    usosPorDia.set(e.data, dia);
  }

  for (const e of escalas) {
    if (!e.homemId || !e.mulherId) adicionar(e.id, "Falta homem ou mulher");
    const homem = e.homemId ? porId.get(e.homemId) : undefined;
    const mulher = e.mulherId ? porId.get(e.mulherId) : undefined;
    if (e.tipo === "quinta_noite") {
      for (const p of [homem, mulher]) if (p?.apenasDomingo) adicionar(e.id, `${p.nome} só pode aos domingos`);
    }
    if (e.tipo === "ensaio" && nomeEnsaio && mulher && mulher.nome.toLowerCase() !== nomeEnsaio.toLowerCase()) {
      adicionar(e.id, `No ensaio a mulher deve ser ${nomeEnsaio}`);
    }
    const dia = usosPorDia.get(e.data)!;
    for (const p of [homem, mulher]) {
      if (p && (dia.get(p.id) ?? 0) > 1) adicionar(e.id, `${p.nome} está escalado(a) mais de uma vez no dia`);
    }
  }
  return avisos;
}
