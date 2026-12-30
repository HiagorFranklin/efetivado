'use client';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/formato';
import { Botao, cn } from './ui';
/** Quem não diz o lugar vê primeiro o Brasil; dá para tirar o filtro na tela. */
export const noBrasil = (f: Record<string, string>) => f.pais || f.cont || f.lat ? f : { ...f, pais: 'BR' };
/** Entende frases inteiras; se a leitura falhar, busca pelas palavras digitadas. */
export function BuscaGlobal({ inicial = '', aoBuscar, className }: { inicial?: string; aoBuscar?: (f: Record<string, string>) => void; className?: string }) {
  const [q, setQ] = useState(inicial), [ocupado, setOcupado] = useState(false), router = useRouter();
  const ir = async () => { setOcupado(true); const f = await api<Record<string, string>>(`interpretar?q=${encodeURIComponent(q)}`).catch(() => ({ q }) as Record<string, string>); setOcupado(false); if (aoBuscar) aoBuscar(f); else router.push(`/vagas/?${new URLSearchParams(noBrasil(f))}`); };
  return <form role="search" onSubmit={e => { e.preventDefault(); void ir(); }} className={cn('flex items-center gap-2 rounded-xl bg-folha p-1.5 text-tinta ring-1 ring-linha focus-within:ring-2 focus-within:ring-acao', className)}><Search className="ml-3 size-5 shrink-0 text-tinta2" aria-hidden /><input type="search" value={q} onChange={e => setQ(e.target.value)} maxLength={200} aria-label="Buscar vagas" placeholder="Cargo, empresa ou uma frase" className="h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-tinta2" /><Botao type="submit" carregando={ocupado}>Buscar</Botao></form>;
}
