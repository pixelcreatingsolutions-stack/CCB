"use server";

import { listarPorteiros, removerInscricaoPush, salvarInscricaoPush } from "@/lib/dados";
import { enviarPush } from "@/lib/push";

type InscricaoSerializada = { endpoint: string; keys?: { p256dh?: string; auth?: string } };

export async function inscreverPushAction(porteiroId: string, inscricao: InscricaoSerializada) {
  const porteiros = await listarPorteiros();
  if (!porteiros.some((p) => p.id === porteiroId && p.ativo)) {
    return { ok: false as const, erro: "Porteiro não encontrado" };
  }
  const { endpoint, keys } = inscricao;
  if (!endpoint?.startsWith("https://") || !keys?.p256dh || !keys?.auth) {
    return { ok: false as const, erro: "Inscrição inválida" };
  }
  await salvarInscricaoPush(porteiroId, endpoint, keys.p256dh, keys.auth);
  return { ok: true as const };
}

export async function cancelarPushAction(endpoint: string) {
  await removerInscricaoPush(endpoint);
  return { ok: true as const };
}

export async function testarPushAction(porteiroId: string) {
  const enviados = await enviarPush(porteiroId, {
    title: "Escala de Porteiros",
    body: "Notificações ativadas! Você receberá um lembrete um dia antes da sua escala.",
    url: "/escala",
  });
  return { ok: enviados > 0 };
}
