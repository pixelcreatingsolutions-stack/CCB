import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/auth";
import { listarPorteiros } from "@/lib/dados";
import type { Porteiro } from "@/lib/escala/tipos";
import { salvarPorteiroAction } from "../actions";

export const metadata: Metadata = { title: "Porteiros | Escala de Porteiros" };

export default function PaginaPorteiros({ searchParams }: PageProps<"/admin/porteiros">) {
  return (
    <>
      <h1>Porteiros</h1>
      <p className="dica">
        Telefone com DDD (ex.: 11 98765-4321). Marque &quot;Só domingo&quot; para quem não pode nas quintas.
      </p>
      <Suspense fallback={<p>Carregando...</p>}>
        <ListaPorteiros searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ListaPorteiros({ searchParams }: { searchParams: PageProps<"/admin/porteiros">["searchParams"] }) {
  await exigirAdmin();
  const [porteiros, params] = await Promise.all([listarPorteiros(), searchParams]);

  return (
    <>
      {params.ok && <p className="sucesso">Alterações salvas.</p>}
      <div className="lista-porteiros">
        {porteiros.map((p) => (
          <FormPorteiro key={p.id} porteiro={p} />
        ))}
      </div>
      <h2>Novo porteiro</h2>
      <FormPorteiro />
    </>
  );
}

function FormPorteiro({ porteiro }: { porteiro?: Porteiro }) {
  return (
    <form action={salvarPorteiroAction} className="cartao linha-porteiro">
      {porteiro && <input type="hidden" name="id" value={porteiro.id} />}
      <input name="nome" defaultValue={porteiro?.nome} placeholder="Nome" required aria-label="Nome" />
      <select name="sexo" defaultValue={porteiro?.sexo ?? "M"} aria-label="Sexo">
        <option value="M">Homem</option>
        <option value="F">Mulher</option>
      </select>
      <input
        name="telefone"
        defaultValue={porteiro?.telefone ?? ""}
        placeholder="WhatsApp com DDD"
        inputMode="tel"
        aria-label="WhatsApp"
      />
      <label className="check">
        <input type="checkbox" name="apenas_domingo" defaultChecked={porteiro?.apenasDomingo ?? false} />
        Só domingo
      </label>
      <label className="check">
        <input type="checkbox" name="ativo" defaultChecked={porteiro?.ativo ?? true} />
        Ativo
      </label>
      <button type="submit">{porteiro ? "Salvar" : "Adicionar"}</button>
    </form>
  );
}
