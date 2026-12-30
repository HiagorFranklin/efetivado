'use client';
import type { VariantProps } from 'class-variance-authority';
import { Loader2, X } from 'lucide-react';
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { botao, caixa, cn } from './ui-servidor';
export * from './ui-servidor';
export function Botao({ className, tipo, tam, carregando, children, ...p }: Omit<ComponentProps<'button'>, 'type'> & VariantProps<typeof botao> & { carregando?: boolean; type?: 'button' | 'submit' }) {
  return <button type={p.type ?? 'button'} {...p} disabled={p.disabled || carregando} aria-busy={carregando || undefined} className={cn(botao({ tipo, tam }), className)}>{carregando && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}</button>;
}
export function Campo({ rotulo, erro, dica, className, ...p }: ComponentProps<'input'> & { rotulo: string; erro?: string; dica?: ReactNode }) {
  const id = useId();
  return <div className={cn('grid content-start gap-1.5', className)}><label htmlFor={id} className="text-[15px] font-medium">{rotulo}</label><input id={id} {...p} aria-invalid={!!erro || undefined} aria-describedby={erro || dica ? `${id}-d` : undefined} className={caixa} />{(erro || dica) && <p id={`${id}-d`} className={cn('text-sm', erro ? 'text-erro' : 'text-tinta2')}>{erro ?? dica}</p>}</div>;
}
export function Area({ rotulo, dica, className, ...p }: ComponentProps<'textarea'> & { rotulo: string; dica?: string }) {
  const id = useId(); return <div className={cn('grid content-start gap-1.5', className)}><label htmlFor={id} className="text-[15px] font-medium">{rotulo}</label><textarea id={id} rows={4} {...p} className={cn(caixa, 'py-2.5')} />{dica && <p className="text-sm text-tinta2">{dica}</p>}</div>;
}
export function Escolha({ rotulo, className, children, oculto, ...p }: ComponentProps<'select'> & { rotulo: string; oculto?: boolean }) {
  const id = useId(); return <div className={cn('grid content-start gap-1.5 min-w-0', className)}><label htmlFor={id} className={oculto ? 'sr-only' : 'text-[15px] font-medium'}>{rotulo}</label><select id={id} {...p} className={cn(caixa, 'text-ellipsis')}>{children}</select></div>;
}
export function Marcar({ rotulo, className, ...p }: Omit<ComponentProps<'input'>, 'type'> & { rotulo: ReactNode }) {
  return <label className={cn('flex min-h-9 cursor-pointer items-start gap-2.5 py-1.5', className)}><input type="checkbox" {...p} className="mt-0.5 size-5 shrink-0 accent-serie" /><span>{rotulo}</span></label>;
}
export const Erro = ({ msg, tentar }: { msg: string; tentar?: () => void }) => <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-erro-f px-4 py-3 text-erro"><span>{msg}</span>{tentar && <button onClick={tentar} className="min-h-9 font-semibold underline underline-offset-4">Tentar de novo</button>}</div>;
export function Janela({ aberta, fechar, titulo, children, className }: { aberta: boolean; fechar: () => void; titulo: string; children: ReactNode; className?: string }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = r.current; if (aberta && !d?.open) d?.showModal(); if (!aberta && d?.open) d.close(); }, [aberta]);
  return <dialog ref={r} aria-labelledby={id} onClose={fechar} onClick={e => { if (e.target === r.current) fechar(); }} className={cn('w-[min(560px,calc(100vw-24px))] rounded-xl bg-folha p-0 shadow-2xl', className)}>{aberta && <div className="p-5 sm:p-6"><div className="mb-4 flex items-start justify-between gap-4"><h2 id={id} className="text-xl">{titulo}</h2><button aria-label="Fechar" onClick={fechar} className="-m-2 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-folha2"><X className="size-5" /></button></div>{children}</div>}</dialog>;
}
