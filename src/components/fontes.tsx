'use client';
import { useEffect, useState } from 'react';
import { api, dataHora, n } from '@/lib/formato';
import { FONTES } from '@/lib/vagas/fontes';
import type { EstadoFonte } from '@/lib/vagas/pacote';
import { Erro } from './ui';
export function ListaFontes() {
  const [s, setS] = useState<{ em: number; fontes: Record<string, EstadoFonte> }>(), [erro, setErro] = useState('');
  useEffect(() => { api<{ em: number; fontes: Record<string, EstadoFonte> }>('status').then(setS).catch(e => setErro(e.message)); }, []);
  return <>{erro && <Erro msg={erro} />}{s && <p className="mb-3 text-tinta2">Última atualização em {dataHora(s.em)}. As vagas são atualizadas cerca de três vezes por dia.</p>}
    <ul className="divide-y divide-linha">{FONTES.map(f => { const x = s?.fontes[f.id]; return <li key={f.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto]"><a href={f.site} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{f.nome}</a><span className="numero">{!s ? '…' : x?.n ? `${n(x.n)} vagas` : 'Não respondeu na última coleta'}</span></li>; })}</ul></>;
}
