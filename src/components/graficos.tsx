'use client';
import { n } from '@/lib/formato';
import { cn } from './ui';
export type Linha = { chave: string; nome: string; valor: number; rotulo?: string; detalhe?: string };
/** Barras horizontais de uma só série, com o valor sempre escrito ao lado. */
export function Barras({ linhas, aoClicar, max }: { linhas: Linha[]; aoClicar?: (c: string) => void; max?: number }) {
  const m = max ?? Math.max(1, ...linhas.map(l => l.valor));
  return <ul className="grid gap-1">{linhas.map(l => { const c = <><span className="flex justify-between gap-3 text-[15px]"><span className="min-w-0 truncate font-medium">{l.nome}</span><span className="numero shrink-0">{l.rotulo ?? n(l.valor)}</span></span><span aria-hidden className="mt-1 block h-2 rounded-sm bg-folha2"><span className="barra-cresce degrade block h-2 rounded-sm" style={{ width: `${Math.max(.6, l.valor / m * 100)}%` }} /></span>{l.detalhe && <span className="mt-0.5 block text-sm text-tinta2">{l.detalhe}</span>}</>; return <li key={l.chave}>{aoClicar ? <button onClick={() => aoClicar(l.chave)} className="-mx-2 block w-[calc(100%+16px)] rounded-md px-2 py-1.5 text-left hover:bg-folha2">{c}</button> : <div className="py-1.5">{c}</div>}</li>; })}</ul>;
}
const curto = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
/** Área das vagas por semana. Cada semana é uma coluna focável com o valor exato. */
export function Semanas({ semanas }: { semanas: { inicio: number; n: number }[] }) {
  const max = Math.max(1, ...semanas.map(s => s.n)), k = semanas.length, y = (v: number) => 100 - v / max * 84, x = (i: number) => (i + .5) / k * 100;
  const pts = semanas.map((s, i) => `${x(i)},${y(s.n)}`).join(' ');
  return <div className="relative h-56"><svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[calc(100%-36px)] w-full overflow-visible"><defs><linearGradient id="g-linha"><stop stopColor="var(--serie2)" /><stop offset="1" stopColor="var(--serie)" /></linearGradient><linearGradient id="g-veu" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity=".04" /></linearGradient><mask id="m-veu"><rect width="100" height="100" fill="url(#g-veu)" /></mask></defs>
    {[25, 50, 75, 100].map(l => <line key={l} x2="100" y1={l} y2={l} stroke="var(--linha)" vectorEffect="non-scaling-stroke" />)}<polygon points={`${x(0)},100 ${pts} ${x(k - 1)},100`} fill="url(#g-linha)" mask="url(#m-veu)" /><polyline points={pts} fill="none" stroke="url(#g-linha)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
    <ol className="absolute inset-0 flex" aria-label="Vagas por semana de publicação">{semanas.map((s, i) => <li key={s.inicio} tabIndex={0} aria-label={`Semana de ${curto(s.inicio)}: ${n(s.n)} vagas`} className="group relative min-w-0 flex-1 rounded-sm"><span aria-hidden className="absolute inset-x-0 top-0 h-[calc(100%-36px)]"><span className={cn('absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-folha bg-serie2', i !== k - 1 && 'opacity-0 group-hover:opacity-100 group-focus:opacity-100')} style={{ top: `${y(s.n)}%` }} /><span className={cn('numero absolute left-1/2 -translate-x-1/2 -translate-y-[150%] whitespace-nowrap rounded bg-folha px-1 text-xs font-semibold', !(i === k - 1 || s.n === max) && 'opacity-0 group-hover:z-10 group-hover:opacity-100 group-focus:opacity-100', i === k - 1 && 'left-auto right-0 translate-x-0')} style={{ top: `${y(s.n)}%` }}>{n(s.n)}</span></span><span aria-hidden className={cn('absolute bottom-0 left-1/2 h-7 -translate-x-1/2 whitespace-nowrap text-xs text-tinta2', i % 3 !== 2 && 'hidden')}>{curto(s.inicio)}</span></li>)}</ol></div>;
}
/** Colunas verticais, com nome e valor sempre visíveis. */
export function Colunas({ linhas }: { linhas: Linha[] }) {
  const max = Math.max(1, ...linhas.map(l => l.valor));
  return <ul className="flex h-64 gap-1.5 sm:gap-2">{linhas.map(l => <li key={l.chave} className="flex min-w-0 flex-1 flex-col justify-end text-center"><span className="numero mb-1 text-sm font-semibold">{n(l.valor)}</span><span aria-hidden className="degrade-v block rounded-t" style={{ height: `${l.valor / max * 68}%`, minHeight: 2 }} /><span className="h-14 border-t border-linha pt-1.5 text-xs leading-tight text-tinta2">{l.nome}</span></li>)}</ul>;
}
const MODOS = [['Presencial', 'presencial', '#8b5cf6'], ['Híbrido', 'hibrido', '#d9822b'], ['Remoto', 'remoto', '#1fb5a8']] as const;
type Modos = { presencial: number; hibrido: number; remoto: number; naoInformado: number };
export function Rosca({ m }: { m: Modos }) {
  const inf = m.presencial + m.hibrido + m.remoto; if (!inf) return <p className="text-tinta2">Nenhum anúncio informa a modalidade.</p>;
  const c = 2 * Math.PI * 40; let ini = 0;
  return <div className="flex flex-wrap items-center gap-x-8 gap-y-4"><svg aria-hidden viewBox="0 0 100 100" className="size-40 -rotate-90">{MODOS.map(([nome, k, cor]) => { const f = m[k] / inf * c, d = ini; ini += f; return f > 0 && <circle key={k} cx="50" cy="50" r="40" fill="none" stroke={cor} strokeWidth="15" strokeDasharray={`${Math.max(0, f - 1.5)} ${c}`} strokeDashoffset={-d}><title>{nome}</title></circle>; })}</svg>
    <ul className="grid gap-2">{MODOS.map(([nome, k, cor]) => <li key={k} className="flex items-center gap-2.5"><i aria-hidden className="size-3 rounded-sm" style={{ background: cor }} /><span className="w-24">{nome}</span><strong className="numero">{Math.round(m[k] / inf * 100)}%</strong></li>)}</ul>{m.naoInformado > 0 && <p className="w-full text-sm text-tinta2">{n(m.naoInformado)} anúncios não informam a modalidade.</p>}</div>;
}
export function Modalidades({ m }: { m: Modos }) {
  const inf = m.presencial + m.hibrido + m.remoto, ps = MODOS.map(([nome, k, cor]) => [nome, m[k], cor] as const); if (!inf) return <p className="text-tinta2">Nenhum anúncio informa a modalidade.</p>;
  return <div><div aria-hidden className="flex h-3.5 gap-0.5 overflow-hidden rounded">{ps.map(([k, v, c]) => v > 0 && <span key={k} style={{ flex: v, background: c }} />)}</div><ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">{ps.map(([k, v, c]) => <li key={k} className="flex items-center gap-1.5"><i aria-hidden className="size-2.5 rounded-sm" style={{ background: c }} />{k} <strong className="numero">{Math.round(v / inf * 100)}%</strong></li>)}</ul>{m.naoInformado > 0 && <p className="mt-1.5 text-sm text-tinta2">{n(m.naoInformado)} anúncios não informam a modalidade.</p>}</div>;
}
