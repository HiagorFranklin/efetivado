'use client';
import { Bookmark, Globe2, Home, Menu, Moon, Search, Sun, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from './contexto';
import { cn } from './ui';
type Item = [string, string, typeof Home];
const ITENS: Item[] = [['/', 'Início', Home], ['/vagas/?pais=BR', 'Buscar vagas', Search], ['/mapa/', 'Mapa', Globe2], ['/salvas/', 'Vagas salvas', Bookmark]];
export const Marca = () => <svg viewBox="0 0 32 32" aria-hidden className="size-8 shrink-0"><rect width="32" height="32" rx="8" fill="#5eead4" /><path d="M16 4.5c-5.3 0-9.3 4-9.3 9 0 6.3 9.3 14.3 9.3 14.3s9.3-8 9.3-14.3c0-5-4-9-9.3-9Z" fill="#0a0c22" /><path d="m11.6 13.7 3.1 3.1 5.9-6" fill="none" stroke="#5eead4" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** O nome sozinho não diz que é um site de vagas, então a explicação vai junto. */
const Nome = () => <span className="grid leading-tight">Efetivado<span className="text-[13px] font-normal text-claro2 [font-stretch:100%]">Vagas de emprego</span></span>;
function Tema() {
  const [escuro, set] = useState<boolean | null>(null); useEffect(() => set(document.documentElement.dataset.tema === 'escuro'), []);
  return <button onClick={() => { const t = escuro ? 'claro' : 'escuro'; document.documentElement.dataset.tema = t; try { localStorage.setItem('tema', t); } catch { /* navegação privada */ } set(!escuro); }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-claro2 hover:bg-mar2 hover:text-white">{escuro ? <Sun className="size-5" /> : <Moon className="size-5" />}{escuro ? 'Tema claro' : 'Tema escuro'}</button>;
}
export function Moldura({ children }: { children: ReactNode }) {
  const { salvas } = useApp(), rota = usePathname(), [aberto, setAberto] = useState(false), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => setAberto(false), [rota]);
  useEffect(() => { if (!aberto) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); btn.current?.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [aberto]);
  const item = ([href, nome, Icone]: Item) => { const at = href === '/' ? rota === '/' : rota.startsWith(href.split('/?')[0].replace(/\/$/, '')); return <li key={href}><Link href={href} aria-current={at ? 'page' : undefined} onClick={() => setAberto(false)} className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-claro2 hover:bg-mar2 hover:text-white', at && 'bg-mar2 text-white shadow-[inset_3px_0_0_var(--color-lima)]')}><Icone className="size-5" aria-hidden />{nome}{href === '/salvas/' && salvas.length > 0 && <span className="numero ml-auto">{salvas.length}</span>}</Link></li>; };
  return <>
    <a href="#conteudo" className="fixed left-2 top-2 z-[60] -translate-y-20 rounded-lg bg-white px-4 py-3 text-mar focus:translate-y-0">Pular para o conteúdo</a>
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-mar px-3 text-claro lg:hidden"><button ref={btn} onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="lateral" aria-label={aberto ? 'Fechar menu' : 'Abrir menu'} className="grid size-11 place-items-center rounded-lg hover:bg-mar2">{aberto ? <X /> : <Menu />}</button><Link href="/" className="flex items-center gap-2.5 text-lg font-bold"><Marca /><Nome /></Link></header>
    {aberto && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setAberto(false)} />}
    <aside id="lateral" className={cn('fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto overflow-x-hidden border-r border-white/10 bg-mar p-4 text-claro transition-[transform,visibility] lg:visible lg:translate-x-0', aberto ? 'visible translate-x-0' : 'invisible -translate-x-full')}>
      <Link href="/" className="mb-7 mt-1 flex items-center gap-3 px-1 text-xl font-bold [font-stretch:110%]"><Marca /><Nome /></Link>
      <nav aria-label="Principal"><ul className="grid gap-1">{ITENS.map(item)}</ul></nav>
      <div className="mt-auto pt-6"><Tema /></div>
    </aside>
    <div className="lg:pl-64"><main id="conteudo" tabIndex={-1} className="min-h-[80vh] outline-none">{children}</main><footer className="flex flex-wrap gap-x-6 gap-y-2 border-t border-linha px-4 py-6 text-[15px] text-tinta2 sm:px-8"><Link href="/fontes/" className="underline underline-offset-4">Fontes e limites dos dados</Link><Link href="/privacidade/" className="underline underline-offset-4">Privacidade</Link></footer></div>
  </>;
}
export const Pagina = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('mx-auto max-w-[1180px] px-4 py-7 sm:px-8 sm:py-10', className)}>{children}</div>;
