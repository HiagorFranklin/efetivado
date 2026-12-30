import { FONTES } from './vagas/fontes';
export const FONTE_NOMES: Record<string, string> = Object.fromEntries(FONTES.map(f => [f.id, f.nome]));
export const BASE = process.env.NEXT_PUBLIC_BASE ?? '';
