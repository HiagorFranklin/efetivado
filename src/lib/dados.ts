// Faz no navegador o que o servidor faria: baixa as vagas uma vez e responde às consultas das telas.
import { BASE } from './nomes';
import { filtrar, lerFiltros, mapa, opcoes, ordenar, painel, preparar, publico, type Ordem } from './vagas/agregador';
import { alternativas, vocabularioDe } from './vagas/alternativas';
import { interpretar } from './vagas/busca';
import { CONTINENTES, PAISES, buscarLugares, carregarLugares, type Lugares } from './vagas/geo';
import { desempacotar, type EstadoFonte, type Pacote } from './vagas/pacote';
import { AREAS } from './vagas/profissoes';
import type { Vaga } from './vagas/tipos';

type Estado = { vagas: Vaga[]; em: number; fontes: Record<string, EstadoFonte>; memo: Map<string, unknown> };
let promessa: Promise<Estado> | undefined;
async function baixar<T>(arquivo: string): Promise<T> {
  let r: Response; try { r = await fetch(`${BASE}/dados/${arquivo}`); } catch { throw new Error('Não foi possível baixar as vagas. Confira sua conexão.'); }
  if (!r.ok) throw new Error('As vagas não estão disponíveis agora. Tente de novo em alguns minutos.');
  return r.json() as Promise<T>;
}
export const estado = () => promessa ??= (async () => {
  const [p, l] = await Promise.all([baixar<Pacote>('vagas.json'), baixar<Lugares>('lugares.json')]);
  const vs = desempacotar(p); carregarLugares(l, p.locais.map(([pais, uf, cidade, lat, lon, cont]) => ({ pais, estado: uf, cidade, lat, lon, cont }) as Vaga['locais'][number]));
  return { vagas: preparar(vs.map(v => ({ ...v, vistoEm: p.em, localTexto: null, busca: '', tituloN: '' }))), em: p.em, fontes: p.fontes, memo: new Map() };
})().catch(e => { promessa = undefined; throw e; });

const ORDENS = ['relevancia', 'data', 'salario'];
/** Mesmas rotas do servidor, sem rede. */
export async function responder(url: string): Promise<unknown> {
  const e = await estado(), [rota, consulta = ''] = url.split('?'), p = new URLSearchParams(consulta), f = lerFiltros(p);
  const memo = <T,>(k: string, fn: () => T): T => { if (!e.memo.has(k)) { if (e.memo.size > 60) e.memo.clear(); e.memo.set(k, fn()); } return e.memo.get(k) as T; };
  switch (rota) {
    case 'base': return { areas: AREAS, continentes: CONTINENTES, paises: [...PAISES.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt')) };
    case 'painel': return memo(`p:${JSON.stringify(f)}`, () => painel(e.vagas, f));
    case 'mapa': { const s = p.get('setor') ?? '', setor = Object.hasOwn(AREAS, s) ? s : 'tecnologia'; return memo(`m:${setor}:${JSON.stringify(f)}`, () => mapa(e.vagas, f, setor)); }
    case 'opcoes': return memo(`o:${f.pais}:${f.estado}`, () => opcoes(e.vagas, f));
    case 'interpretar': return interpretar(p.get('q') ?? '');
    case 'lugares': return buscarLugares(p.get('q')?.slice(0, 80) ?? '');
    case 'status': return { em: e.em, fontes: e.fontes, total: e.vagas.length };
    case 'vagas': {
      const pedida = p.get('ordem') ?? '', o = (ORDENS.includes(pedida) ? pedida : 'relevancia') as Ordem, inicio = Math.max(0, Math.floor(Number(p.get('inicio')) || 0));
      const { itens, moeda } = ordenar(filtrar(e.vagas, f), f, o);
      return { total: itens.length, moedaOrdem: moeda, sugestoes: itens.length ? undefined : alternativas(e.vagas, p, memo('vocabulario', () => vocabularioDe(e.vagas))), vagas: itens.slice(inicio, inicio + 20).map(publico) };
    }
  }
  throw new Error('Consulta desconhecida.');
}
