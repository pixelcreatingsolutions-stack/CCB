"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cancelarPushAction, inscreverPushAction, testarPushAction } from "./actions";

const CHAVE_PORTEIRO = "escala-porteiro-id";

function base64ParaUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normal = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const bruto = window.atob(normal);
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

const semInscricao = () => () => {};

function useNavegador<T>(lerNoCliente: () => T, valorNoServidor: T) {
  return useSyncExternalStore(semInscricao, lerNoCliente, () => valorNoServidor);
}

export function Notificacoes({ porteiros }: { porteiros: { id: string; nome: string }[] }) {
  const temSuporte = useNavegador<boolean | null>(
    () => "serviceWorker" in navigator && "PushManager" in window,
    null,
  );
  const ios = useNavegador(() => /iPad|iPhone|iPod/.test(navigator.userAgent), false);
  const instalado = useNavegador(() => window.matchMedia("(display-mode: standalone)").matches, false);
  const porteiroSalvo = useNavegador(() => localStorage.getItem(CHAVE_PORTEIRO) ?? "", "");

  const [falhaRegistro, setFalhaRegistro] = useState(false);
  const [inscricao, setInscricao] = useState<PushSubscription | null>(null);
  const [porteiroEscolhido, setPorteiroEscolhido] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const suportado = temSuporte === null ? null : temSuporte && !falhaRegistro;
  const porteiroId = porteiroEscolhido ?? porteiroSalvo;

  useEffect(() => {
    if (!temSuporte) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((reg) => reg.pushManager.getSubscription())
      .then(setInscricao)
      .catch(() => setFalhaRegistro(true));
  }, [temSuporte]);

  async function ativar() {
    if (!porteiroId) {
      setMensagem("Escolha seu nome primeiro.");
      return;
    }
    setOcupado(true);
    setMensagem(null);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setMensagem("Permissão de notificação negada. Libere nas configurações do navegador.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ParaUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      });
      const resultado = await inscreverPushAction(porteiroId, JSON.parse(JSON.stringify(sub)));
      if (!resultado.ok) {
        await sub.unsubscribe();
        setMensagem(resultado.erro);
        return;
      }
      localStorage.setItem(CHAVE_PORTEIRO, porteiroId);
      setInscricao(sub);
      const teste = await testarPushAction(porteiroId);
      setMensagem(teste.ok ? "Notificações ativadas!" : "Inscrição salva, mas o teste não foi entregue.");
    } catch (e) {
      setMensagem(`Não foi possível ativar: ${e instanceof Error ? e.message : e}`);
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    if (!inscricao) return;
    setOcupado(true);
    try {
      await cancelarPushAction(inscricao.endpoint);
      await inscricao.unsubscribe();
      setInscricao(null);
      setMensagem("Notificações desativadas neste aparelho.");
    } finally {
      setOcupado(false);
    }
  }

  if (suportado === null) return null;

  return (
    <section className="cartao">
      <h2>Lembretes no celular</h2>
      {!suportado ? (
        ios && !instalado ? (
          <p>
            No iPhone, toque em <strong>Compartilhar</strong> e depois em{" "}
            <strong>Adicionar à Tela de Início</strong>. Abra o app pela tela inicial para ativar os lembretes.
          </p>
        ) : (
          <p>
            Este navegador não suporta notificações. Tente abrir este endereço no Chrome (Android) ou no Safari
            (iPhone).
          </p>
        )
      ) : inscricao ? (
        <>
          <p>Notificações ativadas neste aparelho.</p>
          <button type="button" className="secundario" onClick={desativar} disabled={ocupado}>
            Desativar
          </button>
        </>
      ) : (
        <div className="formulario">
          <label>
            Quem é você?
            <select value={porteiroId} onChange={(e) => setPorteiroEscolhido(e.target.value)}>
              <option value="">Selecione seu nome</option>
              {porteiros.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={ativar} disabled={ocupado}>
            {ocupado ? "Ativando..." : "Ativar notificações"}
          </button>
          {!instalado && (
            <p className="dica">
              Dica: instale o app na tela inicial do celular (menu do navegador, &quot;Adicionar à tela
              inicial&quot;).
            </p>
          )}
        </div>
      )}
      {mensagem && <p className="dica">{mensagem}</p>}
    </section>
  );
}
