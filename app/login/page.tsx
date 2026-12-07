import type { Metadata } from "next";
import Link from "next/link";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar | Escala de Porteiros" };

export default function PaginaLogin() {
  return (
    <main className="container estreito">
      <h1>Área do administrador</h1>
      <FormLogin />
      <p>
        <Link href="/escala">Ver a escala do mês</Link>
      </p>
    </main>
  );
}
