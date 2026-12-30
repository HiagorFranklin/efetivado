'use client';
import { nomeDoEstado } from '@/lib/vagas/geo';
import { LocateFixed, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, dataHora, n } from '@/lib/formato';
import type { Alternativa } from '@/lib/vagas/alternativas';
import type { Lugar } from '@/lib/vagas/geo';
import { CONTRATOS, MODOS, NIVEIS } from '@/lib/vagas/tipos';
import { BuscaGlobal } from './busca-global';
import { useApp } from './contexto';
import { limpo, pegarBase, type Base, type F } from './explorador';
import { Botao, Campo, Erro, Escolha, Marcar, Vazio, caixa, cn } from './ui';
import { FONTE_NOMES } from '@/lib/nomes';
import { CardVazio, VagaCard, type VagaLista } from './vaga-card';

type Resposta = { total: number; moedaOrdem: string | null; vagas: VagaLista[]; sugestoes?: Alternativa[] };
const ORDENS: Record<string, string> = { relevancia: 'Relevância', data: 'Mais recentes', salario: 'Maior salário' };
const LUGAR = ['cont', 'pais', 'estado', 'cidade', 'lat', 'lon', 'raio', 'fora'];

function CampoLugar({ valor, escolher }: { valor: string; escolher: (l: Lugar | null) => void }) {
  const [t, setT] = useState(valor), [ops, setOps] = useState<Lugar[]>([]), [ativo, setAtivo] = useState(-1), [aberto, setAberto] = useState(false), id = useId(), digitou = useRef(false);
  useEffect(() => { setT(valor); digitou.current = false; }, [valor]);
  useEffect(() => { if (!digitou.current || t.trim().length < 2) { setOps([]); return; } const ac = new AbortController(), x = setTimeout(() => api<Lugar[]>(`lugares?q=${encodeURIComponent(t)}`, { sinal: ac.signal }).then(r => { setOps(r); setAtivo(-1); setAberto(true); }).catch(() => {}), 180); return () => { clearTimeout(x); ac.abort(); }; }, [t]);
  const pegar = (l: Lugar) => { digitou.current = false; setAberto(false); setT(l.nome); escolher(l); };
  return <div className="relative grid gap-1.5"><label htmlFor={id} className="text-[15px] font-medium">Cidade ou país</label>
    <input id={id} role="combobox" aria-expanded={aberto && ops.length > 0} aria-controls={`${id}-l`} aria-activedescendant={ativo >= 0 ? `${id}-${ativo}` : undefined} aria-autocomplete="list" autoComplete="off" className={caixa} value={t} placeholder="Qualquer lugar" onChange={e => { digitou.current = true; setT(e.target.value); if (!e.target.value) escolher(null); }} onBlur={() => setTimeout(() => setAberto(false), 150)}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo(a => Math.min(ops.length - 1, a + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo(a => Math.max(0, a - 1)); } else if (e.key === 'Enter' && aberto && ops.length) { e.preventDefault(); pegar(ops[Math.max(0, ativo)]); } else if (e.key === 'Escape') setAberto(false); }} />
    {aberto && ops.length > 0 && <ul id={`${id}-l`} role="listbox" aria-label="Lugares" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-linha bg-folha shadow-xl">{ops.map((l, i) => <li key={`${l.nome}${l.pais}${l.lat}`} id={`${id}-${i}`} role="option" aria-selected={i === ativo} onMouseDown={e => { e.preventDefault(); pegar(l); }} className={cn('cursor-pointer px-3 py-2.5 hover:bg-folha2', i === ativo && 'bg-folha2')}>{l.nome}<span className="block text-sm text-tinta2">{l.tipo === 'pais' ? 'País' : l.detalhe}</span></li>)}</ul>}</div>;
}
const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => <fieldset><legend className="mb-1 text-[15px] font-medium">{titulo}</legend>{children}</fieldset>;

export function Buscador({ inicial }: { inicial: F }) {
  const { avisar } = useApp(), [f, setF] = useState<F>(inicial), [r, setR] = useState<Resposta>(), [erro, setErro] = useState(''), [mais, setMais] = useState(false), [ocupado, setOcupado] = useState(true), [tent, setTent] = useState(0), [base, setBase] = useState<Base>(), [moedas, setMoedas] = useState<string[]>([]), [filtros, setFiltros] = useState(false), geracao = useRef(0);
  const mudar = useCallback((p: F) => setF(a => { const x = { ...a, ...p }; if (!x.moeda) x.smin = x.smax = ''; return limpo(x); }), []);
  const consulta = useMemo(() => new URLSearchParams(limpo(f)).toString(), [f]);
  useEffect(() => { pegarBase().then(setBase).catch(() => {}); }, []);
  useEffect(() => { api<{ moedas: string[] }>(`opcoes?pais=${f.pais ?? ''}`).then(o => setMoedas(o.moedas)).catch(() => {}); }, [f.pais]);
  useEffect(() => { const v = () => setF(Object.fromEntries(new URLSearchParams(location.search))); addEventListener('popstate', v); return () => removeEventListener('popstate', v); }, []);
  useEffect(() => {
    const ac = new AbortController(); geracao.current++; setErro(''); setOcupado(true); setMais(false);
    if (location.search.slice(1) !== consulta) history.replaceState(null, '', consulta ? `?${consulta}` : location.pathname);
    api<Resposta>(`vagas?${consulta}`, { sinal: ac.signal }).then(x => { setR(x); setOcupado(false); }).catch(e => { if (e.name !== 'AbortError') { setErro(e.message); setOcupado(false); } });
    return () => ac.abort();
  }, [consulta, tent]);
  const nomeLugar = f.cidade || (base && f.estado && nomeDoEstado(f.estado)) || base?.paises.find(p => p.code === f.pais)?.nome || (f.cont && base?.continentes[f.cont]) || '';
  const chips = useMemo(() => {
    const c: [string, string[]][] = []; if (f.q) c.push([`“${f.q}”`, ['q']]);
    if (nomeLugar) c.push([f.raio && f.cidade ? `Até ${f.raio} km de ${nomeLugar}` : nomeLugar, LUGAR]); else if (f.raio && f.lat) c.push([`Até ${f.raio} km de você`, LUGAR]); if (f.fora) c.push(['Fora do Brasil', ['fora']]);
    for (const m of (f.modo ?? '').split(',')) if (m in MODOS) c.push([MODOS[m as keyof typeof MODOS], [`modo:${m}`]]); for (const m of (f.nivel ?? '').split(',')) if (m in NIVEIS) c.push([NIVEIS[m as keyof typeof NIVEIS], [`nivel:${m}`]]); for (const m of (f.contrato ?? '').split(',')) if (m in CONTRATOS) c.push([CONTRATOS[m as keyof typeof CONTRATOS], [`contrato:${m}`]]);
    if (f.area && base) c.push([base.areas[f.area] ?? f.area, ['area']]); if (f.empresa) c.push([f.empresa, ['empresa']]); if (f.fonte) c.push([`Fonte: ${FONTE_NOMES[f.fonte] ?? f.fonte}`, ['fonte']]);
    if (f.moeda) c.push([`Salário em ${f.moeda}${f.smin ? `, a partir de ${n(Number(f.smin))}` : ''}${f.smax ? `, até ${n(Number(f.smax))}` : ''}`, ['moeda', 'smin', 'smax']]); if (f.dias) c.push([f.dias === '1' ? 'Últimas 24 horas' : `Últimos ${f.dias} dias`, ['dias']]);
    if (f.desde) c.push([`Encontradas desde ${dataHora(Number(f.desde))}`, ['desde']]); return c;
  }, [f, base, nomeLugar]);
  const tirar = (ks: string[]) => { const x = { ...f }; for (const k of ks) { const [a, b] = k.split(':'); if (b) x[a] = x[a].split(',').filter(v => v !== b).join(','); else x[a] = ''; } mudar(x); };
  const alternar = (k: string, v: string) => { const s = new Set((f[k] ?? '').split(',').filter(Boolean)); if (!s.delete(v)) s.add(v); mudar({ [k]: [...s].join(',') }); };
  const carregar = async () => { if (!r) return; const g = geracao.current; setMais(true); try { const x = await api<Resposta>(`vagas?${consulta}&inicio=${r.vagas.length}`); if (g === geracao.current) setR(a => { const v = new Set(a!.vagas.map(i => i.id)); return { ...x, vagas: [...a!.vagas, ...x.vagas.filter(i => !v.has(i.id))] }; }); } catch (e) { avisar((e as Error).message, true); } setMais(false); };
  const aqui = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => mudar({ ...Object.fromEntries(LUGAR.map(k => [k, ''])), lat: p.coords.latitude.toFixed(1), lon: p.coords.longitude.toFixed(1), raio: '50' }), () => avisar('Seu navegador não liberou a localização. Digite a cidade.', true)) : avisar('Este navegador não informa a localização. Digite a cidade.', true);
  const marcas = (k: string, o: Record<string, string>) => Object.entries(o).map(([v, t]) => <Marcar key={v} rotulo={t} checked={(f[k] ?? '').split(',').includes(v)} onChange={() => alternar(k, v)} />);
  return <div>
    <BuscaGlobal key={f.q ?? ''} inicial={f.q} aoBuscar={x => { const temLugar = LUGAR.some(k => x[k]); mudar({ ...(temLugar && Object.fromEntries(LUGAR.map(k => [k, '']))), q: '', desde: '', ...x }); }} />
    <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
      <div><Botao tipo="secundario" className="w-full lg:hidden" aria-expanded={filtros} onClick={() => setFiltros(!filtros)}><SlidersHorizontal className="size-5" />{filtros ? 'Fechar filtros' : 'Filtros'}</Botao>
        <div className={cn('mt-4 grid content-start gap-5 lg:mt-0 lg:grid', !filtros && 'hidden')}><h2 className="sr-only">Filtros</h2>
          <div className="grid gap-2"><CampoLugar valor={nomeLugar} escolher={l => mudar({ ...Object.fromEntries(LUGAR.map(k => [k, ''])), ...(l && { pais: l.pais, ...(l.tipo === 'cidade' && { cidade: l.nome, estado: l.estado ?? '', lat: String(l.lat), lon: String(l.lon) }) }) })} />
            <Escolha rotulo="Distância" value={f.raio ?? ''} disabled={!f.lat} onChange={e => mudar({ raio: e.target.value })}>{(f.cidade || !f.lat) && <option value="">Só a cidade</option>}{['25', '50', '100', '200', '500'].map(k => <option key={k} value={k}>Até {k} km</option>)}</Escolha>
            <button onClick={aqui} className="flex min-h-10 items-center gap-2 font-medium underline underline-offset-4"><LocateFixed className="size-4" aria-hidden />Perto de mim</button></div>
          <Grupo titulo="Modalidade">{marcas('modo', MODOS)}</Grupo><Grupo titulo="Nível">{marcas('nivel', NIVEIS)}</Grupo><Grupo titulo="Contrato">{marcas('contrato', CONTRATOS)}</Grupo>
          <Escolha rotulo="Publicada" value={f.dias ?? ''} onChange={e => mudar({ dias: e.target.value })}><option value="">Em qualquer data</option><option value="1">Últimas 24 horas</option><option value="3">Últimos 3 dias</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></Escolha>
          <Escolha rotulo="Área profissional" value={f.area ?? ''} onChange={e => mudar({ area: e.target.value })}><option value="">Todas</option>{base && Object.entries(base.areas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Escolha>
          <Campo key={`e${f.empresa}`} rotulo="Empresa" defaultValue={f.empresa} placeholder="Qualquer empresa" onBlur={e => { if (e.target.value !== (f.empresa ?? '')) mudar({ empresa: e.target.value }); }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          <div className="grid gap-2"><Escolha rotulo="Salário por mês" value={f.moeda ?? ''} onChange={e => mudar({ moeda: e.target.value })}><option value="">Com ou sem salário</option>{[...new Set([...moedas, ...(f.moeda ? [f.moeda] : [])])].map(m => <option key={m} value={m}>Informado em {m}</option>)}</Escolha>
            {f.moeda && <div className="grid grid-cols-2 gap-2">{(['smin', 'smax'] as const).map(k => <Campo key={`${k}${f[k]}`} type="number" min={0} step={500} rotulo={k === 'smin' ? 'De' : 'Até'} defaultValue={f[k]} onBlur={e => { if (e.target.value !== (f[k] ?? '')) mudar({ [k]: e.target.value }); }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />)}</div>}</div>
          <Escolha rotulo="Fonte" value={f.fonte ?? ''} onChange={e => mudar({ fonte: e.target.value })}><option value="">Todas</option>{Object.entries(FONTE_NOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Escolha>
          <p className="text-sm text-tinta2">Filtrar por modalidade, nível, contrato ou salário esconde os anúncios que não informam esse dado.</p></div></div>
      <section aria-label="Resultados" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><p role="status" className="text-xl"><strong className="numero">{r ? n(r.total) : '…'}</strong> {r?.total === 1 ? 'vaga' : 'vagas'}</p><div className="flex flex-wrap items-end gap-2">
          <Escolha oculto rotulo="Ordenar por" className="w-48" value={f.ordem ?? 'relevancia'} onChange={e => { mudar({ ordem: e.target.value === 'relevancia' ? '' : e.target.value }); }}>{Object.entries(ORDENS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Escolha></div></div>
        {chips.length > 0 && <ul className="mb-4 flex flex-wrap gap-2">{chips.map(([t, ks]) => <li key={t}><button onClick={() => tirar(ks)} aria-label={`Remover filtro ${t}`} className="flex min-h-9 items-center gap-1.5 rounded-lg bg-serie-f px-3 font-medium hover:line-through">{t}<X className="size-4" aria-hidden /></button></li>)}<li><button onClick={() => setF(f.ordem ? { ordem: f.ordem } : {})} className="min-h-9 px-2 underline underline-offset-4">Limpar tudo</button></li></ul>}
        {f.ordem === 'salario' && r?.moedaOrdem && <p className="mb-3 text-[15px] text-tinta2">Ordenado pelos salários em {r.moedaOrdem}. Outras moedas e anúncios sem salário vêm depois.</p>}
        {erro ? <Erro msg={erro} tentar={() => setTent(tent + 1)} /> : <div className={cn('grid gap-3 transition-opacity', ocupado && r && 'opacity-60')} aria-busy={ocupado}>{!r ? [0, 1, 2, 3, 4].map(i => <CardVazio key={i} />) : r.total ? r.vagas.map(v => <VagaCard key={v.id} v={v} />) : r.sugestoes?.length ? <Vazio titulo="Nenhuma vaga com essa busca exata" acao={<ul className="grid gap-2">{r.sugestoes.map(s => <li key={s.consulta}><Botao tipo="secundario" onClick={() => setF(Object.fromEntries(new URLSearchParams(s.consulta)))}>{s.rotulo}: {n(s.total)} {s.total === 1 ? 'vaga' : 'vagas'}</Botao></li>)}</ul>}>Estas buscas parecidas têm vagas agora.</Vazio> : <Vazio titulo="Nenhuma vaga com esses filtros" acao={<Botao onClick={() => setF({})}>Limpar filtros</Botao>}>Tente tirar um filtro, aumentar a distância ou usar outro nome para o cargo.</Vazio>}</div>}
        {r && r.vagas.length < r.total && !erro && <div className="mt-6 grid justify-items-center gap-2"><Botao tipo="secundario" carregando={mais} onClick={carregar}>Carregar mais vagas</Botao><p className="text-sm text-tinta2">Mostrando {n(r.vagas.length)} de {n(r.total)}</p></div>}
      </section></div>
  </div>;
}
