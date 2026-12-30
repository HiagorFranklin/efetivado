// Agrega as vagas em memória. Nenhum número aqui é estimado: quando a amostra é
// pequena ou falta histórico, o resultado diz isso e a tela mostra a indisponibilidade.
import { PAISES, CONTINENTES, nomeDoEstado, distanciaKm, norm } from './geo';
import { AREAS } from './profissoes';
import { FONTES } from './fontes';
import { termosDe, pontos, type Termo } from './busca';
import { CONTRATOS, MODOS, NIVEIS, SEM_EMPRESA, type Contrato, type Local, type Modo, type Nivel, type Vaga } from './tipos';

export const MIN_SALARIOS = 5;
const DIA = 864e5;
export const FONTES_COMPLETAS = new Set(FONTES.filter(f => f.completa).map(f => f.id));
export type Item = { v: Vaga; locais: Local[] };
export type Hist = { dia: string; empresa: string; pais: string; n: number };
export type Filtros = { cont: string | null; pais: string | null; estado: string | null; cidade: string | null; lat: number | null; lon: number | null; raio: number | null; modo: Modo[]; nivel: Nivel[]; contrato: Contrato[]; area: string | null; empresa: string | null; fonte: string | null; moeda: string | null; smin: number | null; smax: number | null; q: string | null; dias: number | null; desde: number | null; fora: string | null };

/** Parâmetros desconhecidos ou inválidos são ignorados. A faixa salarial é mensal e exige moeda. */
export function lerFiltros(p: URLSearchParams): Filtros {
  const n = (k: string) => { const v = p.get(k); return v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null; };
  const em = (k: string, ok: (v: string) => unknown) => { const v = p.get(k); return v && ok(v) ? v : null; };
  const lista = <T extends string>(k: string, de: Record<T, string>) => (p.get(k) ?? '').split(',').filter((v): v is T => Object.hasOwn(de, v));
  const f: Filtros = {
    cont: em('cont', v => Object.hasOwn(CONTINENTES, v)), pais: em('pais', v => PAISES.has(v)), estado: em('estado', v => nomeDoEstado(v)), cidade: p.get('cidade')?.slice(0, 100) || null,
    lat: n('lat'), lon: n('lon'), raio: n('raio'), modo: lista('modo', MODOS), nivel: lista('nivel', NIVEIS), contrato: lista('contrato', CONTRATOS), area: em('area', v => Object.hasOwn(AREAS, v)),
    empresa: norm(p.get('empresa')?.slice(0, 80)) || null, fonte: em('fonte', v => FONTES.some(f => f.id === v)), moeda: em('moeda', v => /^[A-Z]{3}$/.test(v)), smin: n('smin'), smax: n('smax'),
    q: norm(p.get('q')?.slice(0, 100)) || null, dias: n('dias'), desde: n('desde'), fora: em('fora', v => PAISES.has(v)),
  };
  if (f.lat === null || f.lon === null || !(f.raio! > 0)) f.lat = f.lon = f.raio = null;
  return f;
}
const GEO = ['cont', 'pais', 'estado', 'cidade', 'raio', 'fora'] as const;
const semGeo = (f: Filtros): Filtros => ({ ...f, cont: null, pais: null, estado: null, cidade: null, raio: null, fora: null });

// Anúncio que lista dezenas de países é, na prática, mundial. Contá-lo em cada um
// faria países sem nenhuma vaga própria parecerem ativos. O Brasil fica quando o anúncio o cita:
// o site é para quem procura trabalho daqui (a página de fontes explica a diferença).
const LIMITE_PAISES = 25;
export function preparar(vagas: Vaga[]): Vaga[] {
  for (const v of vagas) {
    const np = new Set(v.locais.map(l => l.pais).filter(Boolean)).size;
    if (np > LIMITE_PAISES) { v.global = np; const br = v.locais.filter(l => l.pais === 'BR').slice(0, 1); v.locais = [...br, ...[...new Set(v.locais.map(l => l.cont).filter(c => c && !(br.length && c === br[0].cont)))].map(cont => ({ pais: null, estado: null, cidade: null, lat: null, lon: null, cont }))]; }
    v.tituloN = ` ${norm(v.titulo)} `;
    v.busca = ` ${norm(`${v.titulo} ${v.empresa} ${v.profissao ?? ''} ${v.comps.join(' ')} ${v.localTexto ?? ''} ${v.locais.map(l => `${l.cidade ?? ''} ${nomeDoEstado(l.estado) ?? ''} ${l.pais ? PAISES.get(l.pais)!.nome : ''}`).join(' ')}`)} `;
  }
  return vagas.sort((a, b) => (b.data ?? 0) - (a.data ?? 0));
}

/** Em `locais` ficam só os que atendem ao recorte geográfico. */
export function filtrar(vagas: Vaga[], f: Filtros, agora = Date.now()): Item[] {
  const termos: Termo[] = f.q ? termosDe(f.q) : [], geo = GEO.some(k => f[k]), r: Item[] = [];
  for (const v of vagas) {
    if (f.modo.length && !(v.modo && f.modo.includes(v.modo))) continue;
    if (f.nivel.length && !(v.nivel && f.nivel.includes(v.nivel))) continue;
    if (f.contrato.length && !(v.contrato && f.contrato.includes(v.contrato))) continue;
    if (f.area && v.area !== f.area) continue;
    if (f.fonte && v.fonte !== f.fonte) continue;
    if (f.empresa && !norm(v.empresa).includes(f.empresa)) continue;
    if (f.dias && !(v.data && agora - v.data <= f.dias * DIA)) continue;
    if (f.desde && !(v.vistoEm > f.desde)) continue;
    if (f.moeda && v.sal?.moeda !== f.moeda) continue;
    if (f.moeda && f.smin !== null && v.sal!.max / 12 < f.smin) continue;
    if (f.moeda && f.smax !== null && v.sal!.min / 12 > f.smax) continue;
    if (termos.length && !termos.every(t => t.some(x => v.busca.includes(x)))) continue;
    let locais = v.locais;
    if (geo) {
      locais = locais.filter(l => (!f.cont || l.cont === f.cont) && (!f.pais || l.pais === f.pais) && (!f.estado || l.estado === f.estado) && (!f.cidade || !!f.raio || l.cidade === f.cidade)
        && (!f.fora || (l.pais && l.pais !== f.fora)) && (!f.raio || (l.lat !== null && l.lon !== null && distanciaKm(f.lat!, f.lon!, l.lat, l.lon) <= f.raio)));
      if (!locais.length) continue;
    }
    r.push({ v, locais });
  }
  return r;
}

export type Ordem = 'relevancia' | 'data' | 'salario' | 'compat';
/** Salários de moedas diferentes não são comparáveis: sem moeda escolhida, vale a mais comum no resultado. */
export function ordenar(itens: Item[], f: Filtros, ordem: Ordem, compat?: Map<string, number>, agora = Date.now()): { itens: Item[]; moeda: string | null } {
  const recente = (a: Item, b: Item) => (b.v.data ?? 0) - (a.v.data ?? 0);
  if (ordem === 'salario') {
    const c = contar(); for (const { v } of itens) c.add(v.sal?.moeda);
    const moeda = f.moeda ?? c.top(1)[0]?.[0] ?? null, s = (i: Item) => i.v.sal && i.v.sal.moeda === moeda ? i.v.sal.max : -1;
    return { moeda, itens: [...itens].sort((a, b) => s(b) - s(a) || recente(a, b)) };
  }
  if (ordem === 'compat' && compat) return { moeda: null, itens: [...itens].sort((a, b) => (compat.get(b.v.id) ?? -1) - (compat.get(a.v.id) ?? -1) || recente(a, b)) };
  if (ordem === 'relevancia' && f.q) {
    const t = termosDe(f.q), p = new Map(itens.map(i => [i, pontos(i.v, t, agora)]));
    return { moeda: null, itens: [...itens].sort((a, b) => p.get(b)! - p.get(a)! || recente(a, b)) };
  }
  return { moeda: null, itens };
}

export const contar = () => { const m = new Map<string, number>(); return { m, add: (k: string | null | undefined) => { if (k) m.set(k, (m.get(k) ?? 0) + 1); }, top: (n = Infinity) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n) }; };

export function salarios(itens: Pick<Item, 'v'>[]) {
  const m = new Map<string, number[]>();
  for (const { v } of itens) {
    // Vaga aberta a vários países não informa a qual deles o salário se refere
    if (!v.sal || v.global || new Set(v.locais.map(l => l.pais)).size > 1) continue;
    if (!m.has(v.sal.moeda)) m.set(v.sal.moeda, []);
    m.get(v.sal.moeda)!.push((v.sal.min + v.sal.max) / 24); // anual para mensal
  }
  return [...m].filter(([, l]) => l.length >= MIN_SALARIOS).map(([moeda, l]) => {
    l.sort((a, b) => a - b); const h = l.length >> 1;
    return { moeda, n: l.length, media: Math.round(l.reduce((a, b) => a + b, 0) / l.length), mediana: Math.round(l.length % 2 ? l[h] : (l[h - 1] + l[h]) / 2) };
  }).sort((a, b) => b.n - a.n);
}

export type VagaPublica = { id: string; titulo: string; empresa: string; url: string; data: number | null; modo: Modo | null; nivel: Nivel | null; contrato: Contrato | null; area: string | null; fonte: string; sal: Vaga['sal']; comps: string[]; alertas: Vaga['alertas']; local: string; aviso?: string };
export const publico = ({ v, locais }: Item): VagaPublica => ({
  id: v.id, titulo: v.titulo, empresa: v.empresa, url: v.url, data: v.data, modo: v.modo, nivel: v.nivel, contrato: v.contrato, comps: v.comps.slice(0, 6), alertas: v.alertas, area: v.area ? AREAS[v.area] : null, fonte: v.fonte, sal: v.sal ?? null, aviso: v.aviso,
  local: v.global ? `Remota, aberta a ${v.global} países` : locais.length ? [...new Set(locais.map(l => [l.cidade, l.cidade ? null : nomeDoEstado(l.estado), l.pais ? PAISES.get(l.pais)!.nome : CONTINENTES[l.cont ?? '']].filter(Boolean).join(', ')))].slice(0, 3).join(' · ') + (locais.length > 3 ? ` e mais ${locais.length - 3}` : '') : 'Local não especificado',
});

/** Crescimento = variação real entre dois retratos diários, só com empresas presentes em ambos. */
export type Crescimento = { disponivel: boolean; desde?: string | null; em?: string | null; de?: string; ate?: string; paises?: Record<string, { antes: number; agora: number; pct?: number | null }> };
export function crescimento(historico: Hist[], minimoDias = 7): Crescimento {
  const dias = [...new Set(historico.map(h => h.dia))].sort();
  if (!dias.length) return { disponivel: false, desde: null, em: null };
  const hoje = dias.at(-1)!, t = Date.parse(hoje);
  const ref = dias.filter(d => t - Date.parse(d) >= minimoDias * DIA && t - Date.parse(d) <= 45 * DIA).at(-1);
  if (!ref) return { disponivel: false, desde: dias[0], em: new Date(Math.max(Date.parse(dias[0]), t - 45 * DIA) + minimoDias * DIA).toISOString().slice(0, 10) };
  const emp = (d: string) => new Set(historico.filter(h => h.dia === d).map(h => h.empresa)), a = emp(ref), b = emp(hoje), paises: NonNullable<Crescimento['paises']> = {};
  for (const h of historico) if ((h.dia === ref || h.dia === hoje) && a.has(h.empresa) && b.has(h.empresa)) { const p = paises[h.pais] ??= { antes: 0, agora: 0 }; p[h.dia === ref ? 'antes' : 'agora'] += h.n; }
  for (const p of Object.values(paises)) p.pct = p.antes >= 10 ? (p.agora - p.antes) / p.antes * 100 : null;
  return { disponivel: true, de: ref, ate: hoje, paises };
}

export type Painel = ReturnType<typeof painel>;
export function painel(vagas: Vaga[], f: Filtros, agora = Date.now()) {
  const itens = filtrar(vagas, f, agora);
  const prof = contar(), emp = contar(), pais = contar(), cont = contar(), est = contar(), area = contar(), modos = { presencial: 0, hibrido: 0, remoto: 0, naoInformado: 0 };
  const semanas = Array.from({ length: 12 }, (_, i) => ({ inicio: agora - (12 - i) * 7 * DIA, n: 0 })), quente = new Map<string, [number, number]>();
  let recentes = 0, semLocal = 0, semCidade = 0, completas = 0, comSal = 0;
  for (const { v, locais } of itens) {
    prof.add(v.profissao); emp.add(v.empresa === SEM_EMPRESA ? null : v.empresa); area.add(v.area);
    for (const k of new Set(locais.map(l => l.pais))) pais.add(k);
    for (const k of new Set(locais.map(l => l.cont))) cont.add(k);
    for (const k of new Set(locais.map(l => l.estado))) est.add(k);
    modos[v.modo ?? 'naoInformado']++;
    if (!locais.length) semLocal++; else if (!locais.some(l => l.cidade)) semCidade++;
    if (v.data && agora - v.data <= 7 * DIA) recentes++;
    if (v.sal) comSal++;
    if (FONTES_COMPLETAS.has(v.fonte) && v.data) {
      completas++;
      const s = 11 - Math.floor((agora - v.data) / (7 * DIA)); if (s >= 0 && s < 12) semanas[s].n++;
      if (v.profissao) { const q = quente.get(v.profissao) ?? [0, 0] as [number, number]; q[0]++; if (agora - v.data <= 30 * DIA) q[1]++; quente.set(v.profissao, q); }
    }
  }
  const total = itens.length, min = total > 2000 ? 50 : 10;
  return {
    total, recentes, semLocal, semCidade, comSal, empresas: emp.m.size, modos,
    profissoes: prof.top(8).map(([nome, n]) => ({ nome, n })), empresasTop: emp.top(8).map(([nome, n]) => ({ nome, n })),
    paises: pais.top().map(([code, n]) => ({ code, nome: PAISES.get(code)!.nome, n })), estados: est.top(12).map(([code, n]) => ({ code, nome: nomeDoEstado(code), n })),
    continentes: cont.top().map(([code, n]) => ({ code, nome: CONTINENTES[code], n })), areas: area.top().map(([code, n]) => ({ code, nome: AREAS[code], n })),
    salarios: salarios(itens), minSalarios: MIN_SALARIOS,
    evolucao: { base: completas, semanas },
    emAlta: [...quente].filter(([, [t]]) => t >= min).map(([nome, [t, r]]) => ({ nome, total: t, recentes: r, pct: r / t * 100 })).sort((a, b) => b.pct - a.pct).slice(0, 8),
    ultimas: itens.slice(0, 5).map(publico),
  };
}

export type PaisMapa = { n: number; total: number; setor: number; cresc?: number | null };
export function mapa(vagas: Vaga[], f: Filtros, setor: string) {
  const base = filtrar(vagas, semGeo(f)), paises: Record<string, PaisMapa> = {}, cidades = new Map<string, Local & { n: number }>();
  const P = (c: string) => paises[c] ??= { n: 0, total: 0, setor: 0 };
  for (const { v, locais } of base) {
    for (const c of new Set(locais.map(l => l.pais))) if (c) P(c).n++;
    const vistas = new Set<string>();
    for (const l of locais) if (l.cidade) {
      const k = `${l.estado ?? l.pais}|${l.cidade}`; if (vistas.has(k)) continue; vistas.add(k);
      const c = cidades.get(k); if (c) c.n++; else cidades.set(k, { ...l, n: 1 });
    }
  }
  for (const { v } of filtrar(vagas, { ...semGeo(f), area: null })) for (const c of new Set(v.locais.map(l => l.pais))) if (c) { const p = P(c); p.total++; if (v.area === setor) p.setor++; }
  return { paises, cidades: { type: 'FeatureCollection', features: [...cidades.values()].map(c => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [c.lon, c.lat] }, properties: { cidade: c.cidade, estado: c.estado, pais: c.pais, n: c.n } })) } };
}

export function opcoes(vagas: Vaga[], f: Filtros) {
  const est = contar(), cid = contar(), moeda = contar();
  for (const v of vagas) {
    moeda.add(v.sal?.moeda);
    if (f.pais) {
      const ls = v.locais.filter(l => l.pais === f.pais);
      for (const k of new Set(ls.map(l => l.estado))) est.add(k);
      for (const k of new Set(ls.filter(l => !f.estado || l.estado === f.estado).map(l => l.cidade))) cid.add(k);
    }
  }
  return { estados: est.top().map(([code, n]) => ({ code, nome: nomeDoEstado(code), n })), cidades: cid.top(300).map(([nome, n]) => ({ nome, n })), moedas: moeda.top().filter(m => m[1] >= MIN_SALARIOS).map(m => m[0]) };
}
