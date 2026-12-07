import Link from "next/link";
import { sairAction } from "./actions";

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="topo">
        <nav className="container nav">
          <strong>Escala de Porteiros</strong>
          <Link href="/admin/escala">Escala</Link>
          <Link href="/admin/porteiros">Porteiros</Link>
          <Link href="/escala">Página pública</Link>
          <form action={sairAction} className="sair">
            <button type="submit" className="secundario">
              Sair
            </button>
          </form>
        </nav>
      </header>
      <main className="container">{children}</main>
    </>
  );
}
