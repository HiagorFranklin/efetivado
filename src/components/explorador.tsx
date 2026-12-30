'use client';
import { SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, dinheiro, n, pct, quando } from '@/lib/formato';
import type { mapa, opcoes, painel } from '@/lib/vagas/agregador';
import type { Pais } from '@/lib/vagas/geo';
import { Barras, Modalidades } from './graficos';
import { Botao, Erro, botao, cn } from './ui';
import { BASE } from '@/lib/nomes';

export type F = Record<string, string>;
export type DadosPainel = ReturnType<typeof painel>;
type DadosMapa = ReturnType<typeof mapa>;
export type Base = { areas: Record<string, string>; continentes: Record<string, string>; paises: Pais[] };
type Api = { dados: (d: DadosMapa, o: { camada: string; setor: string; F: F }) => void; focar: (f: F) => void; remover: () => void };
let baseP: Promise<Base> | undefined; export const pegarBase = () => (baseP ??= api<Base>('base').catch(e => { baseP = undefined; throw e; }));
const CAMADAS = [['concentracao', 'Vagas'], ['calor', 'Mapa de calor'], ['setor', 'Por setor']] as const;
export const limpo = (f: F) => Object.fromEntries(Object.entries(f).filter(([, v]) => v));
const sel = 'mt-1 block h-11 w-full min-w-0 text-ellipsis rounded-lg border border-white/20 bg-mar2 px-2.5 text-white disabled:opacity-50 [&>option]:bg-white [&>option]:text-mar';

export function Explorador({ inicial = {}, completo, aoDados }: { inicial?: F; completo?: boolean; aoDados?: (d: DadosPainel) => void }) {
  const [f, setF] = useState<F>(inicial), [d, setD] = useState<DadosPainel>(), [m, setM] = useState<DadosMapa>(), [op, setOp] = useState<ReturnType<typeof opcoes>>(), [base, setBase] = useState<Base>(), [erro, setErro] = useState(''), [falhaMapa, setFalhaMapa] = useState('');
  const [camada, setCamada] = useState('concentracao'), [setor, setSetor] = useState('tecnologia'), [filtros, setFiltros] = useState(false), [tentativa, setTentativa] = useState(0);
  const el = useRef<HTMLDivElement>(null), mapaApi = useRef<Api>(null), [pronto, setPronto] = useState(false), cb = useRef(aoDados); cb.current = aoDados;
  const mudar = useCallback((p: F) => setF(a => { const x = { ...a, ...p }; if (p.cont !== undefined && p.cont !== a.cont) x.pais = p.pais ?? ''; if (x.pais !== a.pais) { x.estado = p.estado ?? ''; x.cidade = p.cidade ?? ''; } if (x.estado !== a.estado && p.cidade === undefined) x.cidade = ''; if (x.cidade !== a.cidade || !x.cidade) { x.lat = p.lat ?? ''; x.lon = p.lon ?? ''; if (!x.cidade) x.raio = ''; } if (!x.moeda) x.smin = x.smax = ''; return x; }), []);
  const consulta = useMemo(() => new URLSearchParams(limpo(f)).toString(), [f]);
  useEffect(() => { pegarBase().then(setBase).catch(e => setErro(e.message)); }, [tentativa]);
  useEffect(() => {
    const ac = new AbortController(); setErro('');
    Promise.all([api<DadosPainel>(`painel?${consulta}`, { sinal: ac.signal }), api<DadosMapa>(`mapa?${consulta}&setor=${setor}`, { sinal: ac.signal }), api<ReturnType<typeof opcoes>>(`opcoes?pais=${f.pais ?? ''}&estado=${f.estado ?? ''}`, { sinal: ac.signal })])
      .then(([a, b, c]) => { setD(a); setM(b); setOp(c); if (!consulta) cb.current?.(a); }).catch(e => { if (e.name !== 'AbortError') setErro(e.message); });
    if (completo) history.replaceState(null, '', consulta ? `?${consulta}` : location.pathname);
    return () => ac.abort();
  }, [consulta, setor, tentativa, completo, f.pais, f.estado]);
  useEffect(() => {
    if (!base || !el.current) return; let vivo = true; const nome = new Map(base.paises.map(p => [p.code, p.nome])), url = `${location.origin}${BASE}/mapa.js`;
    (async () => { try { const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url); if (!vivo) return; const x: Api = await mod.criarMapa(el.current, { selecionar: (p: F) => mudar(p), nomeDe: (c: string) => nome.get(c) ?? c, n, paisesBase: base.paises, aoFalhar: (t: string) => setFalhaMapa(t) }); if (!vivo) return x.remover(); mapaApi.current = x; setPronto(true); } catch { if (vivo) setFalhaMapa('O mapa não carregou. O painel ao lado e a busca continuam funcionando.'); } })();
    return () => { vivo = false; mapaApi.current?.remover(); mapaApi.current = null; setPronto(false); };
  }, [base, mudar]);
  useEffect(() => { if (pronto && m) mapaApi.current?.dados(m, { camada, setor, F: f }); }, [pronto, m, camada, setor, f]);
  useEffect(() => { if (pronto) mapaApi.current?.focar(f); }, [pronto, f.cont, f.pais, f.estado, f.cidade, f.raio]); // eslint-disable-line react-hooks/exhaustive-deps
  const paisNome = base?.paises.find(p => p.code === f.pais)?.nome, lugar = f.cidade || op?.estados.find(e => e.code === f.estado)?.nome || paisNome || (f.cont && base?.continentes[f.cont]) || 'Mundo', geo = !!(f.pais || f.cont);
  const campo = (rot: string, k: string, ops: [string, string][], todos: string, dis = false) => <label className="min-w-0 text-sm text-claro2">{rot}<select className={sel} value={f[k] ?? ''} disabled={dis} onChange={e => { const v = e.target.value; if (k === 'cidade' && v) { const c = m?.cidades.features.find(x => x.properties.cidade === v && x.properties.pais === f.pais && (!f.estado || x.properties.estado === f.estado)); mudar({ cidade: v, estado: c?.properties.estado ?? f.estado ?? '', ...(c && { lat: String(c.geometry.coordinates[1]), lon: String(c.geometry.coordinates[0]) }) }); } else mudar({ [k]: v }); }}><option value="">{todos}</option>{ops.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  return <section aria-label="Mapa de oportunidades" className="bg-mar text-claro">
    {completo && base && <div className="px-4 pt-4 sm:px-8 lg:px-6"><Botao tipo="secundario" className="mb-3 w-full border-claro2 text-white hover:bg-mar2 md:hidden" aria-expanded={filtros} onClick={() => setFiltros(!filtros)}><SlidersHorizontal className="size-5" />Filtros{Object.keys(limpo(f)).length > 0 && ` (${Object.keys(limpo(f)).filter(k => !['lat', 'lon'].includes(k)).length})`}</Botao>
      <div className={cn('grid grid-cols-2 gap-2.5 pb-4 md:grid md:grid-cols-5', !filtros && 'hidden')}>
        {campo('Continente', 'cont', Object.entries(base.continentes), 'Todos')}{campo('País', 'pais', base.paises.filter(p => !f.cont || p.cont === f.cont).map(p => [p.code, p.nome]), 'Todos')}{campo('Estado ou província', 'estado', op?.estados.map(e => [e.code, `${e.nome} (${n(e.n)})`]) ?? [], 'Todos', !f.pais)}{campo('Cidade', 'cidade', op?.cidades.map(x => [x.nome, `${x.nome} (${n(x.n)})`]) ?? [], 'Todas', !f.pais)}{campo('Raio da cidade', 'raio', ['25', '50', '100', '200', '500'].map(k => [k, `${k} km`]), 'Só a cidade', !f.cidade || !f.lat)}
        {campo('Modalidade', 'modo', [['presencial', 'Presencial'], ['hibrido', 'Híbrido'], ['remoto', 'Remoto']], 'Todas')}{campo('Área profissional', 'area', Object.entries(base.areas), 'Todas')}{campo('Moeda do salário', 'moeda', op?.moedas.map(x => [x, x]) ?? [], 'Qualquer')}
        {(['smin', 'smax'] as const).map(k => <label key={k} className="text-sm text-claro2">{k === 'smin' ? 'Mínimo por mês' : 'Máximo por mês'}<input key={f.moeda} type="number" min={0} step={500} inputMode="numeric" disabled={!f.moeda} defaultValue={f[k]} onBlur={e => mudar({ [k]: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} placeholder={f.moeda ? 'Sem limite' : 'Escolha a moeda'} className={cn(sel, 'placeholder:text-claro2/70')} /></label>)}
      </div>{consulta && <button onClick={() => setF({})} className="mb-3 min-h-9 underline underline-offset-4">Limpar filtros</button>}</div>}
    {erro && <div className="px-4 pb-4"><Erro msg={erro} tentar={() => setTentativa(t => t + 1)} /></div>}
    <div className={cn('grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_350px]', completo ? 'lg:h-[max(600px,calc(100vh-190px))]' : 'lg:h-[660px]')}>
      <div className="relative h-[460px] overflow-hidden lg:h-full"><div ref={el} className="!absolute inset-0" />
        <div role="group" aria-label="Camada do mapa" className="absolute inset-x-3 top-3 z-[2] flex w-fit max-w-[calc(100%-24px)] overflow-x-auto [scrollbar-width:none] rounded-lg border border-white/15 bg-mar/90 p-1">{CAMADAS.map(([id, nome]) => <button key={id} aria-pressed={camada === id} onClick={() => setCamada(id)} className={cn('min-h-10 whitespace-nowrap rounded-md px-2.5 text-[15px] sm:px-3 text-claro2 hover:text-white', camada === id && 'bg-mar2 font-semibold text-white shadow-[inset_0_-2px_0_var(--color-lima)]')}>{nome}</button>)}</div>
        <div className="absolute bottom-8 left-3 z-[2] max-w-[250px] rounded-lg bg-mar/95 p-3 text-sm">
          {camada === 'setor' ? <><label className="block">Parcela das vagas do país em<select className={cn(sel, 'h-10')} value={setor} onChange={e => setSetor(e.target.value)}>{base && Object.entries(base.areas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><Rampa cor="#3b2a86,#7440e0,#6f8cf2,#7ff5e6" a="0%" b="60% ou mais" /></> : <Rampa titulo={camada === 'calor' ? 'Concentração por cidade' : 'Vagas por país'} cor="#3b2a86,#7440e0,#6f8cf2,#7ff5e6" a="Poucas" b="Muitas" />}
        </div>{falhaMapa && <p role="status" className="absolute inset-x-6 top-24 z-[3] mx-auto max-w-md rounded-lg bg-white p-4 text-mar">{falhaMapa}</p>}{!pronto && !falhaMapa && <p role="status" className="absolute inset-0 grid place-items-center text-claro2">Carregando o mapa…</p>}</div>
      <div aria-label={`Resumo de ${lugar}`} role="region" tabIndex={0} className="overflow-auto bg-folha p-5 text-tinta [scrollbar-width:thin]">
        <header className="flex items-start justify-between gap-3"><h2 className="text-2xl">{lugar}{f.raio && <span className="block text-base font-normal text-tinta2">e até {f.raio} km em volta</span>}</h2>{geo && <button aria-label="Voltar ao mundo" onClick={() => mudar({ cont: '', pais: '' })} className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-folha2"><X className="size-5" /></button>}</header>
        {!d ? <div className="mt-4 grid gap-3"><div className="esqueleto h-14" /><div className="esqueleto h-40" /></div> : !d.total ? <p className="mt-3 text-tinta2">Nenhuma vaga das nossas fontes atende a esta seleção. Isso não quer dizer que não existam vagas aqui, só que elas não estão nas fontes integradas.</p> : <div className="mt-2 grid gap-5 [&_h3]:mb-1.5 [&_h3]:text-base">
          <div><p><span className="numero text-4xl font-bold">{n(d.total)}</span> {d.total === 1 ? 'vaga aberta' : 'vagas abertas'}</p><p className="text-tinta2">{n(d.recentes)} publicadas nos últimos 7 dias, em {n(d.empresas)} {d.empresas === 1 ? 'empresa' : 'empresas'}</p></div>
          <Link href={`/vagas/?${consulta}`} className={botao()}>Ver todas as vagas</Link>
          <div><h3>Salário por mês</h3>{d.salarios.length ? <ul className="grid gap-2">{d.salarios.slice(0, 3).map(s => <li key={s.moeda}><strong className="numero">{dinheiro(s.media, s.moeda)}</strong> em média<span className="block text-sm text-tinta2">Metade paga até {dinheiro(s.mediana, s.moeda)}. Base: {n(s.n)} anúncios em {s.moeda}.</span></li>)}</ul> : <p className="text-tinta2">Sem média: menos de {d.minSalarios} anúncios desta seleção informam o salário.</p>}</div>
          <div><h3>Modalidade</h3><Modalidades m={d.modos} /></div>
          <div><h3>Quem mais contrata</h3><Barras linhas={d.empresasTop.slice(0, 5).map(x => ({ chave: x.nome, nome: x.nome, valor: x.n }))} /></div>
          <div><h3>Profissões mais procuradas</h3><Barras linhas={d.profissoes.slice(0, 5).map(x => ({ chave: x.nome, nome: x.nome, valor: x.n }))} /></div>
          {d.emAlta.length > 0 && <div><h3>Profissões em alta</h3><Barras max={100} linhas={d.emAlta.slice(0, 4).map(x => ({ chave: x.nome, nome: x.nome, valor: x.pct, rotulo: pct(x.pct) }))} /><p className="text-sm text-tinta2">Parcela das vagas abertas publicada nos últimos 30 dias.</p></div>}
          <div><h3>Publicadas recentemente</h3><ul className="grid gap-3">{d.ultimas.slice(0, 4).map(v => <li key={v.id}><a href={v.url} target="_blank" rel="noopener" className="font-medium underline-offset-4 hover:underline">{v.titulo}</a><span className="block text-sm text-tinta2">{v.empresa}, {quando(v.data).toLowerCase()}</span></li>)}</ul></div>
        </div>}
      </div>
    </div>
  </section>;
}
const Rampa = ({ titulo, cor, a, b }: { titulo?: string; cor: string; a: string; b: string }) => <div>{titulo}<div aria-hidden className="mb-1 mt-2 h-2 rounded-sm" style={{ background: `linear-gradient(90deg,${cor})` }} /><div className="flex justify-between gap-6 text-claro2"><span>{a}</span><span>{b}</span></div></div>;
