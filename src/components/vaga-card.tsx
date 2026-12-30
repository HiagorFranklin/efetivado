'use client';
import { AlertTriangle, Banknote, Bookmark, Building2, Clock, MapPin } from 'lucide-react';
import { quando, salarioMes } from '@/lib/formato';
import { FONTE_NOMES } from '@/lib/nomes';
import type { VagaPublica } from '@/lib/vagas/agregador';
import { CONTRATOS, MODOS, NIVEIS } from '@/lib/vagas/tipos';
import { useApp } from './contexto';
import { Etiqueta, cn } from './ui';
export type VagaLista = VagaPublica;
function BotaoSalvar({ v }: { v: VagaPublica }) {
  const { salvas, salvar } = useApp(), salva = salvas.some(x => x.id === v.id);
  return <button onClick={() => salvar(v)} aria-pressed={salva} aria-label={salva ? 'Remover das salvas' : 'Salvar vaga'} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-folha2"><Bookmark className={cn('size-5', salva && 'fill-acao stroke-acao')} /></button>;
}
/** O título leva direto ao anúncio original, em outra aba. */
export function VagaCard({ v }: { v: VagaLista }) {
  const nova = v.data && Date.now() - v.data < 3 * 864e5, fonte = FONTE_NOMES[v.fonte] ?? v.fonte;
  return <article className="group relative rounded-xl border border-linha bg-folha p-4 transition-colors hover:border-serie sm:p-5">
    <div className="flex items-start gap-3 sm:gap-4">
      <div className="min-w-0 flex-1"><h3 className="break-words text-lg leading-snug"><a href={v.url} target="_blank" rel="noopener" className="underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline">{v.titulo}<span className="sr-only">, abre o anúncio em outra aba</span></a></h3>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-tinta2 [&>li]:flex [&>li]:min-w-0 [&>li]:items-center [&>li]:gap-1.5 [&_svg]:size-4 [&_svg]:shrink-0"><li className="font-medium text-tinta"><Building2 aria-hidden />{v.empresa}</li><li><MapPin aria-hidden /><span className="line-clamp-1">{v.local}</span></li><li><Clock aria-hidden />{quando(v.data)}</li>{v.sal && <li className="font-medium text-tinta"><Banknote aria-hidden />{salarioMes(v.sal)}</li>}</ul>
        {v.aviso && <p className="mt-3 max-w-[65ch] text-[15px]">{v.aviso}</p>}</div>
      <div className="relative z-[1] -mr-2 -mt-2"><BotaoSalvar v={v} /></div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-1.5">{nova && <Etiqueta tom="serie">Nova</Etiqueta>}{v.alertas.length > 0 && <Etiqueta tom="atencao"><AlertTriangle className="size-3.5" aria-hidden />Verifique o anúncio</Etiqueta>}{v.modo && <Etiqueta>{MODOS[v.modo]}</Etiqueta>}{v.nivel && <Etiqueta>{NIVEIS[v.nivel]}</Etiqueta>}{v.contrato && v.contrato !== 'estagio' && <Etiqueta>{CONTRATOS[v.contrato]}</Etiqueta>}{v.comps.slice(0, 5).map(c => <span key={c} className="px-1 text-sm text-tinta2">{c}</span>)}<span className="ml-auto text-sm text-tinta2">via {fonte}</span></div>
  </article>;
}
export const CardVazio = () => <div className="esqueleto h-32" />;
