'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, dataHora, n, pct } from '@/lib/formato';
import { BASE } from '@/lib/nomes';
import { BuscaGlobal, noBrasil } from './busca-global';
import { Explorador, type DadosPainel } from './explorador';
import { Barras, Colunas, Rosca, Semanas } from './graficos';
import { Bloco, Erro, Vazio, botao, cn } from './ui';
import { CardVazio, VagaCard, type VagaLista } from './vaga-card';
const EXEMPLOS = ['Recepcionista em São Paulo', 'Engenheiro civil no Brasil', 'Desenvolvedor sênior remoto'];
const VELHO = 3 * 864e5;
export function Inicio() {
  const [s, setS] = useState<{ em: number }>(), [hora, setHora] = useState<number>(), [d, setD] = useState<DadosPainel>(), dados = useCallback((x: DadosPainel) => setD(x), []); useEffect(() => { setHora(new Date().getHours()); api<{ em: number }>('status').then(setS).catch(() => {}); }, []);
  const oi = hora === undefined ? 'Olá' : hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  return <>
    <section className="brilho px-4 pb-6 pt-7 text-claro sm:px-8 sm:pt-9"><h1 className="text-3xl sm:text-4xl xl:text-5xl">{oi}. Qual é o próximo trabalho?</h1>
      <div className="mt-6 max-w-3xl"><BuscaGlobal /><p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-claro2">Por exemplo: {EXEMPLOS.map(e => <ExemploLink key={e} t={e} />)}</p></div></section>
    <section aria-label="Indicadores" className="bg-mar px-4 pb-6 text-claro sm:px-8"><dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/15 pt-5 md:grid-cols-4">
      <Ind r="Vagas no Brasil" v={d && (d.paises.find(p => p.code === 'BR')?.n ?? 0)} s="Inclui remotas abertas a quem mora aqui" href="/vagas/?pais=BR" /><Ind r="Vagas no mundo" v={d?.total} s={s && `Atualizado em ${dataHora(s.em)}`} href="/vagas/" /><Ind r="Novas em 7 dias" v={d?.recentes} /><Ind r="Empresas contratando" v={d?.empresas} />
    </dl></section>
    {s && Date.now() - s.em > VELHO && <p role="status" className="bg-atencao-f px-4 py-3 text-atencao sm:px-8">As vagas não são atualizadas desde {dataHora(s.em)}. Algumas podem já ter fechado.</p>}
    <Explorador aoDados={dados} />
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-4 py-6 sm:px-6 md:grid-cols-2 xl:grid-cols-12 [&>section]:min-w-0">
      <Bloco className="md:col-span-2 xl:col-span-5"><h2 className="text-xl">Quando as vagas foram publicadas</h2><p className="mb-4 mt-1 text-[15px] text-tinta2">Vagas ainda abertas, por semana. Semanas antigas ficam menores porque parte das vagas já fechou. Só entram fontes que mostram todas as vagas da empresa.</p>{d ? <Semanas semanas={d.evolucao.semanas} /> : <div className="esqueleto h-56" />}</Bloco>
      <Bloco className="xl:col-span-4"><h2 className="mb-4 text-xl">Vagas por continente</h2>{d ? <Colunas linhas={d.continentes.map(p => ({ chave: p.code, nome: p.nome.replace('América do', 'Am.'), valor: p.n }))} /> : <div className="esqueleto h-64" />}<p className="mt-2 text-sm text-tinta2">Uma vaga aberta em vários lugares conta em cada um deles.</p></Bloco>
      <Bloco className="xl:col-span-3"><h2 className="mb-4 text-xl">Modalidade</h2>{d ? <Rosca m={d.modos} /> : <div className="esqueleto h-60" />}</Bloco>
      <Bloco className="md:col-span-2 xl:col-span-6"><h2 className="mb-1 text-xl">Vagas por área</h2><p className="mb-3 text-[15px] text-tinta2">Escolha uma área para ver as vagas dela.</p>{d ? <div className="md:columns-2 md:gap-8 [&_li]:break-inside-avoid [&_ul]:block"><Barras linhas={d.areas.map(p => ({ chave: p.code, nome: p.nome, valor: p.n }))} aoClicar={c => { location.href = `${BASE}/vagas/?area=${c}`; }} /></div> : <div className="esqueleto h-80" />}</Bloco>
      <Bloco className="xl:col-span-3"><h2 className="mb-3 text-xl">Países com mais vagas</h2>{d ? <Barras linhas={d.paises.slice(0, 8).map(p => ({ chave: p.code, nome: p.nome, valor: p.n }))} /> : <div className="esqueleto h-64" />}</Bloco>
      <Bloco className="xl:col-span-3"><h2 className="text-xl">Profissões em alta</h2><p className="mb-3 mt-1 text-[15px] text-tinta2">Parcela das vagas abertas publicada nos últimos 30 dias.</p>{d ? <Barras max={100} linhas={d.emAlta.slice(0, 6).map(p => ({ chave: p.nome, nome: p.nome, valor: p.pct, rotulo: pct(p.pct), detalhe: `${n(p.recentes)} de ${n(p.total)} vagas` }))} /> : <div className="esqueleto h-64" />}</Bloco>
    </div>
    <div className="max-w-[980px] px-4 pb-10 pt-2 sm:px-6"><Feed /></div></>;
}
const ExemploLink = ({ t }: { t: string }) => <button className="min-h-8 text-white underline underline-offset-4" onClick={async () => { const f = await api<Record<string, string>>(`interpretar?q=${encodeURIComponent(t)}`).catch(() => ({ q: t }) as Record<string, string>); location.href = `${BASE}/vagas/?${new URLSearchParams(noBrasil(f))}`; }}>{t}</button>;
const Ind = ({ r, v, s, href }: { r: string; v?: number | null; s?: React.ReactNode; href?: string }) => <div className="relative"><dt className="text-claro2">{r}</dt><dd className="numero text-3xl font-bold sm:text-4xl">{v === undefined ? <span className="esqueleto block h-9 w-24 !bg-mar2" /> : v === null ? '–' : href ? <Link href={href} className="hover:underline underline-offset-4 decoration-2">{n(v)}</Link> : n(v)}</dd>{s && <dd className="text-sm text-claro2">{s}</dd>}</div>;
function Feed() {
  const abas = [['brasil', 'No Brasil', 'ordem=data&pais=BR'], ['novas', 'No mundo', 'ordem=data'], ['fora', 'Internacionais', 'ordem=data&fora=BR'], ['remotas', 'Remotas', 'ordem=data&modo=remoto']], [aba, setAba] = useState(abas[0][0]), [r, setR] = useState<{ vagas: VagaLista[] }>(), [erro, setErro] = useState(''), [t, setT] = useState(0), q = abas.find(a => a[0] === aba)![2];
  useEffect(() => { const ac = new AbortController(); setR(undefined); setErro(''); api<{ vagas: VagaLista[] }>(`vagas?${q}`, { sinal: ac.signal }).then(setR).catch(e => { if (e.name !== 'AbortError') setErro(e.message); }); return () => ac.abort(); }, [q, t]);
  return <section aria-labelledby="feed"><h2 id="feed" className="mb-3 text-2xl">Oportunidades</h2><div role="group" aria-label="Filtrar oportunidades" className="mb-4 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">{abas.map(([id, nome]) => <button key={id} aria-pressed={aba === id} onClick={() => setAba(id)} className={cn('min-h-11 whitespace-nowrap rounded-lg px-4 font-medium hover:bg-folha2', aba === id && 'bg-tinta text-fundo hover:bg-tinta')}>{nome}</button>)}</div>
    {erro ? <Erro msg={erro} tentar={() => setT(t + 1)} /> : <div className="grid grid-cols-[minmax(0,1fr)] gap-3" aria-busy={!r}>{r ? r.vagas.length ? r.vagas.slice(0, 7).map(v => <VagaCard key={v.id} v={v} />) : <Vazio titulo="Nenhuma vaga aqui por enquanto">As vagas aparecem quando a próxima coleta terminar.</Vazio> : [0, 1, 2, 3].map(i => <CardVazio key={i} />)}</div>}<Link href={`/vagas/?${q}`} className={cn(botao({ tipo: 'secundario' }), 'mt-4')}>Ver todas</Link></section>;
}
