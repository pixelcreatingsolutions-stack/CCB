import "server-only";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { inscricoesPush, removerInscricaoPush } from "./dados";

let configurado = false;

export function pushConfigurado() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function configurar() {
  if (configurado) return;
  setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  configurado = true;
}

export type NotificacaoPush = { title: string; body: string; url?: string };

/** Envia a notificação para todos os aparelhos do porteiro. Retorna quantos receberam. */
export async function enviarPush(porteiroId: string, notificacao: NotificacaoPush): Promise<number> {
  if (!pushConfigurado()) return 0;
  configurar();

  const inscricoes = await inscricoesPush(porteiroId);
  let enviados = 0;
  await Promise.all(
    inscricoes.map(async (i) => {
      try {
        await sendNotification(
          { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
          JSON.stringify(notificacao),
          { TTL: 60 * 60 * 24 },
        );
        enviados++;
      } catch (e) {
        if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
          await removerInscricaoPush(i.endpoint);
        } else {
          console.error("Falha ao enviar push", e);
        }
      }
    }),
  );
  return enviados;
}
