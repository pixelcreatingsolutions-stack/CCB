import { enviarLembretesDeAmanha } from "@/lib/lembretes";

export const maxDuration = 60;

export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return Response.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const resultado = await enviarLembretesDeAmanha();
  return Response.json(resultado);
}
