// Versão do navegador: a localização das vagas já vem pronta da coleta (coleta/geo.ts);
// aqui ficam só os nomes, a busca de lugares e a distância.
import type { Local } from './tipos';
export type Pais = { code: string; nome: string; cont: string | null; lat: number; lon: number };
export const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss').replace(/ø/gi, 'o').replace(/ł/gi, 'l').toLowerCase().replace(/[.'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const CONTINENTES: Record<string, string> = { AF: 'África', AS: 'Ásia', EU: 'Europa', NA: 'América do Norte e Central', SA: 'América do Sul', OC: 'Oceania' };
export const PAISES = new Map<string, Pais>();
const estados = new Map<string, string>();
type Cidade = { nome: string; n: string; estado: string | null; pais: string; lat: number; lon: number };
const cidades = new Map<string, Cidade>();
export const nomeDoEstado = (c: string | null) => (c && estados.get(c)) || null;
export type Lugares = { paises: Pais[]; estados: Record<string, string>; cidades: [string, string, number, number][] };
const guardar = (nome: string, estado: string | null, pais: string, lat: number, lon: number) => { const k = `${estado ?? pais}|${nome}`; if (!cidades.has(k)) cidades.set(k, { nome, n: norm(nome), estado, pais, lat, lon }); };
export function carregarLugares(l: Lugares, locais: Local[]) {
  for (const p of l.paises) PAISES.set(p.code, p);
  for (const [c, n] of Object.entries(l.estados)) estados.set(c, n);
  for (const [n, e, a, o] of l.cidades) guardar(n, e, 'BR', a, o);
  for (const x of locais) if (x.cidade && x.pais && x.lat !== null && x.lon !== null) guardar(x.cidade, x.estado, x.pais, x.lat, x.lon);
}
/** Nomes em português de cidades cuja base usa o nome local ou inglês. */
const EM_PORTUGUES: Record<string, string> = { berlim: 'berlin', 'nova york': 'new york city', 'nova iorque': 'new york city', londres: 'london', lisboa: 'lisbon', munique: 'munich', toquio: 'tokyo', roma: 'rome', milao: 'milan', madri: 'madrid', genebra: 'geneve', zurique: 'zurich', viena: 'vienna', praga: 'prague', varsovia: 'warsaw', moscou: 'moscow', pequim: 'beijing', xangai: 'shanghai', 'cidade do mexico': 'mexico city', 'sao francisco': 'san francisco', hamburgo: 'hamburg', amsterda: 'amsterdam', bruxelas: 'brussels', copenhague: 'copenhagen', estocolmo: 'stockholm', atenas: 'athens', seul: 'seoul', singapura: 'singapore', nuremberg: 'nurnberg', turim: 'turin', florenca: 'florence', napoles: 'naples', edimburgo: 'edinburgh', bogota: 'bogota', toronto: 'toronto' };
export const nomeLocal = (n: string) => EM_PORTUGUES[n] ?? n;
export type Lugar = { tipo: 'pais' | 'cidade'; nome: string; pais: string; estado?: string | null; detalhe?: string; lat: number; lon: number };
/** Cidades do Brasil primeiro; elas já chegam da maior para a menor. */
export function buscarLugares(q: string, limite = 8): Lugar[] {
  const n = nomeLocal(norm(q)); if (n.length < 2) return [];
  const r: Lugar[] = [];
  for (const p of PAISES.values()) if (norm(p.nome).startsWith(n)) r.push({ tipo: 'pais', nome: p.nome, pais: p.code, lat: p.lat, lon: p.lon });
  const cs: Cidade[] = []; for (const c of cidades.values()) if (c.n.startsWith(n)) cs.push(c);
  cs.sort((a, b) => Number(b.n === n) - Number(a.n === n) || Number(b.pais === 'BR') - Number(a.pais === 'BR'));
  for (const c of cs.slice(0, limite)) r.push({ tipo: 'cidade', nome: c.nome, estado: c.estado, detalhe: [nomeDoEstado(c.estado), PAISES.get(c.pais)?.nome].filter(Boolean).join(', '), pais: c.pais, lat: c.lat, lon: c.lon });
  return r.slice(0, limite);
}
/** Só nomes exatos de estado. Entre homônimos, vale o do Brasil. */
export function resolver(nome: string): Local[] {
  const n = norm(nome), a = [...estados].filter(([, e]) => norm(e) === n || norm(e).replace(/^(state of|provincia de|estado de|region of) /, '') === n), e = a.find(([c]) => c.startsWith('BR.')) ?? (a.length === 1 ? a[0] : undefined);
  if (!e) return []; const pais = e[0].slice(0, 2); return [{ pais, estado: e[0], cidade: null, lat: null, lon: null, cont: PAISES.get(pais)?.cont ?? null }];
}
export function distanciaKm(a: number, b: number, c: number, d: number) {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
