export type Sexo = "M" | "F";

export type TipoEvento = "quinta_noite" | "domingo_manha" | "domingo_noite" | "ensaio";

export type Porteiro = {
  id: string;
  nome: string;
  sexo: Sexo;
  telefone: string | null;
  apenasDomingo: boolean;
  ativo: boolean;
};

export type Evento = {
  data: string; // YYYY-MM-DD
  tipo: TipoEvento;
};

export type Alocacao = Evento & {
  homemId: string | null;
  mulherId: string | null;
};

export const NOMES_TIPO: Record<TipoEvento, string> = {
  quinta_noite: "Culto de quinta à noite",
  domingo_manha: "Culto de domingo de manhã",
  domingo_noite: "Culto de domingo à noite",
  ensaio: "Ensaio",
};

export const NOMES_TIPO_CURTO: Record<TipoEvento, string> = {
  quinta_noite: "Qui noite",
  domingo_manha: "Dom manhã",
  domingo_noite: "Dom noite",
  ensaio: "Ensaio",
};

export const ORDEM_TIPO: Record<TipoEvento, number> = {
  quinta_noite: 0,
  domingo_manha: 1,
  ensaio: 2,
  domingo_noite: 3,
};
