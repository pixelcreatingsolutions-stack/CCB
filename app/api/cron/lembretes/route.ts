import { enviarLembretesDeAmanha } from "@/lib/lembretes";

export const maxDuration = 60;

function autorizado(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (segredo) return request.headers.get("authorization") === `Bearer ${segredo}`;
  // Sem CRON_SECRET, aceita só o agendador da Vercel. Rodar fora de hora não duplica nada,
  // pois cada escala recebe um único lembrete (lembrete_enviado).
  return (request.headers.get("user-agent") ?? "").startsWith("vercel-cron/");
}

export async function GET(request: Request) {
  if (!autorizado(request)) {
    return Response.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const resultado = await enviarLembretesDeAmanha();
  return Response.json(resultado);
}
