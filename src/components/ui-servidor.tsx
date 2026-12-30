import { cva } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

export const botao = cva('inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-55 text-center', {
  variants: { tipo: { primario: 'bg-acao text-acao-t hover:brightness-110', secundario: 'border border-tinta2 text-tinta hover:bg-folha2', suave: 'text-tinta hover:bg-folha2', perigo: 'border border-erro text-erro hover:bg-erro-f' }, tam: { m: 'min-h-11 px-5 text-base', p: 'min-h-10 px-3.5 text-[15px]', icone: 'size-11 shrink-0' } },
  defaultVariants: { tipo: 'primario', tam: 'm' },
});
export const caixa = 'w-full min-h-11 rounded-lg border border-linha bg-folha px-3 text-tinta placeholder:text-tinta2/80 disabled:opacity-55 aria-invalid:border-erro';
export const Bloco = ({ className, ...p }: ComponentProps<'section'>) => <section {...p} className={cn('rounded-xl border border-linha bg-folha p-5 sm:p-6', className)} />;
export const Etiqueta = ({ className, tom = 'neutro', ...p }: ComponentProps<'span'> & { tom?: 'neutro' | 'serie' | 'atencao' | 'erro' }) => <span {...p} className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-medium', { neutro: 'bg-folha2 text-tinta', serie: 'bg-serie-f text-tinta', atencao: 'bg-atencao-f text-atencao', erro: 'bg-erro-f text-erro' }[tom], className)} />;
export const Vazio = ({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) => <div className="grid justify-items-start gap-2 rounded-xl border border-dashed border-tinta2/50 p-6"><p className="text-lg font-semibold">{titulo}</p>{children && <div className="max-w-[60ch] text-tinta2">{children}</div>}{acao && <div className="mt-2">{acao}</div>}</div>;
export const Titulo = ({ children, sub, acao }: { children: ReactNode; sub?: ReactNode; acao?: ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl sm:text-4xl">{children}</h1>{sub && <p className="mt-2 max-w-[65ch] text-tinta2">{sub}</p>}</div>{acao}</div>;
