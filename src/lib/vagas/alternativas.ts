import { filtrar, lerFiltros } from './agregador';
import { VAZIAS } from './busca';
import { PAISES, nomeDoEstado, norm } from './geo';
import type { Vaga } from './tipos';

export type Alternativa = { rotulo: string; consulta: string; total: number };
/** Palavras que aparecem em pelo menos três títulos: raras demais costumam ser erro de digitação do próprio anúncio. */
export function vocabularioDe(vagas: Vaga[]): Map<string, number> {
  const m = new Map<string, number>(); for (const v of vagas) for (const p of new Set(v.tituloN.trim().split(' '))) if (p.length > 3) m.set(p, (m.get(p) ?? 0) + 1);
  for (const [p, n] of m) if (n < 3) m.delete(p); return m;
}
/** Distância de edição; devolve `max + 1` assim que passar do limite. */
export function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const at = [i]; for (let j = 1; j <= b.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...at) > max) return max + 1; ant = at;
  }
  return ant[b.length];
}
export function corrigir(q: string, vocab: Map<string, number>): string {
  return norm(q).split(' ').map(p => {
    if (p.length < 5 || vocab.has(p) || VAZIAS.has(p)) return p;
    let melhor = p, d = (p.length < 8 ? 1 : 2) + 1, n = 0;
    for (const [x, qtd] of vocab) { const y = distancia(p, x, d); if (y < d || (y === d && melhor !== p && qtd > n)) { melhor = x; d = y; n = qtd; } }
    return melhor;
  }).join(' ');
}
const EXTRAS = ['modo', 'nivel', 'contrato', 'area', 'empresa', 'fonte', 'moeda', 'smin', 'smax', 'dias', 'desde', 'compativeis'];
/** Para uma busca sem resultado: até três buscas próximas que têm vagas, da mais parecida para a menos. */
export function alternativas(vagas: Vaga[], p: URLSearchParams, vocab: Map<string, number>): Alternativa[] {
  const r: Alternativa[] = [], vistos = new Set([p.toString()]), q = corrigir(p.get('q') ?? '', vocab), ps = q.split(' ').filter(x => x && !VAZIAS.has(x));
  const qs = [q, ...[1, 2, 3].map(k => ps.slice(0, -k).join(' '))].filter((x, i) => i === 0 || x), semCidade = ['cidade', 'raio', 'lat', 'lon'];
  const lugares = [[], ...(p.get('cidade') || p.get('raio') ? [semCidade] : []), ...(p.get('estado') || p.get('cidade') ? [[...semCidade, 'estado']] : [])];
  const temExtras = EXTRAS.some(k => p.get(k));
  for (const texto of qs) for (const extras of temExtras ? [[], EXTRAS] : [[]]) for (const tirar of lugares) {
    if (r.length >= 3) return r;
    const x = new URLSearchParams(p); for (const k of [...tirar, ...extras, 'inicio']) x.delete(k); if (texto) x.set('q', texto); else x.delete('q');
    if (vistos.has(x.toString()) || ![...x.keys()].some(k => k !== 'ordem')) continue; vistos.add(x.toString());
    const f = lerFiltros(x), total = filtrar(vagas, f).length; if (!total) continue;
    const lugar = f.cidade ?? nomeDoEstado(f.estado) ?? (f.pais && PAISES.get(f.pais)?.nome);
    r.push({ rotulo: [texto && `“${texto}”`, lugar, extras.length && 'sem os outros filtros'].filter(Boolean).join(', '), consulta: x.toString(), total });
  }
  return r;
}
