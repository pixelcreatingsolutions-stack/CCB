type EnvioPorteiro = { id: string; nome: string; link: string | null };

export function EnvioWhatsApp({
  habilitado,
  linkGrupo,
  porteiros,
}: {
  habilitado: boolean;
  linkGrupo: string;
  porteiros: EnvioPorteiro[];
}) {
  return (
    <div className="cartao">
      <p className="dica">
        Cada botão abre o WhatsApp com a mensagem pronta. É só tocar em enviar.
      </p>
      <BotaoLink href={habilitado ? linkGrupo : null}>Enviar tabela completa (escolher grupo)</BotaoLink>
      <ul className="envio-lista">
        {porteiros.map((p) => (
          <li key={p.id}>
            <span>
              {p.nome}
              {!p.link && <small className="aviso"> sem telefone</small>}
            </span>
            <BotaoLink href={habilitado ? p.link : null} secundario>
              Enviar
            </BotaoLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BotaoLink({
  href,
  secundario,
  children,
}: {
  href: string | null;
  secundario?: boolean;
  children: React.ReactNode;
}) {
  const classe = `botao${secundario ? " secundario" : ""}`;
  if (!href) {
    return (
      <span className={`${classe} desabilitado`} aria-disabled="true">
        {children}
      </span>
    );
  }
  return (
    <a className={classe} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
