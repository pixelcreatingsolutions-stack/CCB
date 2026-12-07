import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { escalasDoMes, listarPorteiros, mesPublicado } from "@/lib/dados";
import {
  formatarDataCurta,
  formatarMesExtenso,
  hojeBrasilia,
  lerMes,
  mesAtualBrasilia,
  proximoMes,
} from "@/lib/escala/datas";
import { NOMES_TIPO } from "@/lib/escala/tipos";
import { Notificacoes } from "./notificacoes";

export const metadata: Metadata = { title: "Escala de Porteiros" };

export default function PaginaEscala({ searchParams }: PageProps<"/escala">) {
  return (
    <main className="container">
      <Suspense fallback={<p>Carregando escala...</p>}>
        <ConteudoEscala searchParams={searchParams} />
      </Suspense>
      <p className="dica">
        <Link href="/login">Área do administrador</Link>
      </p>
    </main>
  );
}

async function ConteudoEscala({ searchParams }: { searchParams: PageProps<"/escala">["searchParams"] }) {
  const params = await searchParams;
  const mesParam = typeof params.mes === "string" ? params.mes : undefined;
  const mes = lerMes(mesParam) ? mesParam! : mesAtualBrasilia();

  const [porteiros, publicado] = await Promise.all([listarPorteiros(), mesPublicado(mes)]);
  const escalas = publicado ? await escalasDoMes(mes) : [];
  const nomes = new Map(porteiros.map((p) => [p.id, p.nome]));
  const hoje = hojeBrasilia();

  return (
    <>
      <div className="cabecalho-mes">
        <Link href={`/escala?mes=${proximoMes(mes, -1)}`} className="botao secundario">
          &larr;
        </Link>
        <h1>Porteiros: {formatarMesExtenso(mes)}</h1>
        <Link href={`/escala?mes=${proximoMes(mes, 1)}`} className="botao secundario">
          &rarr;
        </Link>
      </div>

      {escalas.length === 0 ? (
        <p className="cartao">A escala deste mês ainda não foi publicada.</p>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Culto</th>
                <th>Homem</th>
                <th>Mulher</th>
              </tr>
            </thead>
            <tbody>
              {escalas.map((e) => (
                <tr key={e.id} className={e.data === hoje ? "destaque" : undefined}>
                  <td>{formatarDataCurta(e.data)}</td>
                  <td>{NOMES_TIPO[e.tipo]}</td>
                  <td>{e.homemId ? nomes.get(e.homemId) : "-"}</td>
                  <td>{e.mulherId ? nomes.get(e.mulherId) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Notificacoes porteiros={porteiros.filter((p) => p.ativo).map((p) => ({ id: p.id, nome: p.nome }))} />
    </>
  );
}
