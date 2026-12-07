"use client";

import { useActionState } from "react";
import { entrarAction } from "./actions";

export function FormLogin() {
  const [erro, acao, pendente] = useActionState(entrarAction, null);

  return (
    <form action={acao} className="cartao formulario">
      <label>
        E-mail
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Senha
        <input name="senha" type="password" required autoComplete="current-password" />
      </label>
      {erro && <p className="erro">{erro}</p>}
      <button type="submit" disabled={pendente}>
        {pendente ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
