import { describe, expect, it } from "vitest";
import { eventosDoMes } from "./datas";
import { contarEscalas, gerarEscala } from "./gerar";
import type { Porteiro } from "./tipos";

function porteiro(nome: string, sexo: "M" | "F", apenasDomingo = false): Porteiro {
  return { id: nome.toLowerCase(), nome, sexo, telefone: null, apenasDomingo, ativo: true };
}

const PORTEIROS: Porteiro[] = [
  porteiro("Marcio", "M", true),
  porteiro("Silvio", "M"),
  porteiro("Elizeu", "M"),
  porteiro("Carlos", "M"),
  porteiro("Gercilio", "M", true),
  porteiro("Silvia", "F"),
  porteiro("Joanita", "F"),
  porteiro("Izabel", "F"),
  porteiro("Eduarda", "F"),
];

const opcoes = (ano: number, mes: number) => ({
  ano,
  mes,
  porteiros: PORTEIROS,
  paresPreferenciais: [["gercilio", "silvia"]] as [string, string][],
  mulherEnsaioId: "eduarda",
});

const MESES = Array.from({ length: 12 }, (_, i) => [2026, i + 1] as const);

describe("eventosDoMes", () => {
  it("cria quintas, domingos manhã/noite e um ensaio no primeiro domingo (dez/2026)", () => {
    const eventos = eventosDoMes(2026, 12);
    const quintas = eventos.filter((e) => e.tipo === "quinta_noite").map((e) => e.data);
    expect(quintas).toEqual(["2026-12-03", "2026-12-10", "2026-12-17", "2026-12-24", "2026-12-31"]);
    expect(eventos.filter((e) => e.tipo === "domingo_manha")).toHaveLength(4);
    expect(eventos.filter((e) => e.tipo === "domingo_noite")).toHaveLength(4);
    expect(eventos.filter((e) => e.tipo === "ensaio")).toEqual([{ data: "2026-12-06", tipo: "ensaio" }]);
  });
});

describe("gerarEscala", () => {
  it.each(MESES)("respeita todas as regras em %i-%i", (ano, mes) => {
    const escala = gerarEscala(opcoes(ano, mes));
    const sexo = new Map(PORTEIROS.map((p) => [p.id, p.sexo]));

    expect(escala).toHaveLength(eventosDoMes(ano, mes).length);
    for (const a of escala) {
      expect(sexo.get(a.homemId!)).toBe("M");
      expect(sexo.get(a.mulherId!)).toBe("F");
      if (a.tipo === "ensaio") expect(a.mulherId).toBe("eduarda");
      if (a.tipo === "quinta_noite") {
        expect(["gercilio", "marcio"]).not.toContain(a.homemId);
      }
    }

    const porDia = new Map<string, string[]>();
    for (const a of escala) {
      porDia.set(a.data, [...(porDia.get(a.data) ?? []), a.homemId!, a.mulherId!]);
    }
    for (const ids of porDia.values()) {
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("deixa Gercilio com Silvia na maioria das vezes", () => {
    let juntos = 0;
    let total = 0;
    for (const [ano, mes] of MESES) {
      for (const a of gerarEscala(opcoes(ano, mes))) {
        if (a.homemId === "gercilio") {
          total++;
          if (a.mulherId === "silvia") juntos++;
        }
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(juntos / total).toBeGreaterThanOrEqual(0.7);
  });

  it("distribui a carga de forma equilibrada", () => {
    for (const [ano, mes] of MESES) {
      const contagem = contarEscalas(gerarEscala(opcoes(ano, mes)));
      const homens = PORTEIROS.filter((p) => p.sexo === "M").map((p) => contagem[p.id] ?? 0);
      const mulheres = PORTEIROS.filter((p) => p.sexo === "F").map((p) => contagem[p.id] ?? 0);
      expect(Math.max(...homens) - Math.min(...homens)).toBeLessThanOrEqual(2);
      expect(Math.max(...mulheres) - Math.min(...mulheres)).toBeLessThanOrEqual(2);
    }
  });

  it("nunca repete alguém no mesmo dia, mesmo faltando gente (deixa a vaga vazia)", () => {
    const poucos = PORTEIROS.map((p) =>
      ["silvio", "elizeu", "carlos", "joanita", "izabel"].includes(p.id) ? { ...p, ativo: false } : p,
    );
    const escala = gerarEscala({ ...opcoes(2026, 12), porteiros: poucos });
    const porDia = new Map<string, string[]>();
    for (const a of escala) {
      const ids = [a.homemId, a.mulherId].filter((id): id is string => Boolean(id));
      porDia.set(a.data, [...(porDia.get(a.data) ?? []), ...ids]);
    }
    for (const ids of porDia.values()) {
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(escala.some((a) => a.homemId === null || a.mulherId === null)).toBe(true);
  });

  it("ignora porteiros inativos", () => {
    const porteiros = PORTEIROS.map((p) => (p.id === "carlos" ? { ...p, ativo: false } : p));
    const escala = gerarEscala({ ...opcoes(2026, 12), porteiros });
    expect(escala.some((a) => a.homemId === "carlos")).toBe(false);
  });
});
