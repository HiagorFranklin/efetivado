export type Local = { pais: string | null; estado: string | null; cidade: string | null; lat: number | null; lon: number | null; cont: string | null };
export type Modo = 'presencial' | 'hibrido' | 'remoto';
export type Nivel = 'estagio' | 'junior' | 'pleno' | 'senior' | 'lideranca';
export type Contrato = 'integral' | 'parcial' | 'temporario' | 'estagio';
export type Alerta = { tipo: string; trecho: string };
export type Salario = { min: number; max: number; moeda: string };
/** O que cada fonte entrega, antes da classificação. */
export type Bruta = { id: string; titulo: string; empresa: string; url: string; data: number | null; localTexto?: string | null; locais: Local[]; modo: Modo | null; sal?: Salario | null; contrato?: string | null; expira?: number | null; descricao?: string; versao?: string; /** Função ou departamento declarados pela fonte: define a área quando o título não basta. */ setor?: string };
/** Vaga no índice em memória (sem a descrição, que fica só no banco). */
export type Vaga = {
  id: string; fonte: string; titulo: string; empresa: string; url: string; data: number | null; vistoEm: number; modo: Modo | null; nivel: Nivel | null; contrato: Contrato | null;
  profissao: string | null; area: string | null; localTexto: string | null; locais: Local[]; sal: Salario | null; comps: string[]; alertas: Alerta[]; global?: number; busca: string; tituloN: string; /** Como se candidatar, quando não é por um link. */ aviso?: string;
};
export const MODOS: Record<Modo, string> = { presencial: 'Presencial', hibrido: 'Híbrido', remoto: 'Remoto' };
export const NIVEIS: Record<Nivel, string> = { estagio: 'Estágio', junior: 'Júnior', pleno: 'Pleno', senior: 'Sênior', lideranca: 'Liderança' };
export const CONTRATOS: Record<Contrato, string> = { integral: 'Tempo integral', parcial: 'Meio período', temporario: 'Temporário ou PJ', estagio: 'Estágio' };

/** Alguns anúncios não dizem quem contrata; não contam como empresa. */
export const SEM_EMPRESA = 'Empresa não informada';
