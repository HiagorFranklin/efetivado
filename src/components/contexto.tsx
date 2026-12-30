'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { VagaPublica } from '@/lib/vagas/agregador';
type Aviso = { id: number; texto: string; erro?: boolean };
/** Vagas salvas ficam só neste navegador. */
type Ctx = { salvas: VagaPublica[]; salvar: (v: VagaPublica) => void; avisar: (t: string, erro?: boolean) => void };
const C = createContext<Ctx>(null!); export const useApp = () => useContext(C);
const CHAVE = 'efetivado.salvas';
const ler = (): VagaPublica[] => { try { const l = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); return Array.isArray(l) ? l.filter(v => v && typeof v.id === 'string' && typeof v.titulo === 'string' && /^https?:\/\//.test(v.url) && Array.isArray(v.comps) && Array.isArray(v.alertas)) : []; } catch { return []; } };
export function Provedor({ children }: { children: ReactNode }) {
  const [salvas, setSalvas] = useState<VagaPublica[]>([]), [avisos, setAvisos] = useState<Aviso[]>([]);
  useEffect(() => { setSalvas(ler()); const f = (e: StorageEvent) => { if (e.key === CHAVE) setSalvas(ler()); }; addEventListener('storage', f); return () => removeEventListener('storage', f); }, []);
  const avisar = useCallback((texto: string, erro?: boolean) => { const id = Math.random(); setAvisos(a => [...a.slice(-2), { id, texto, erro }]); setTimeout(() => setAvisos(a => a.filter(x => x.id !== id)), 6000); }, []);
  const salvar = useCallback((v: VagaPublica) => {
    const l = ler(), tinha = l.some(x => x.id === v.id), nova = tinha ? l.filter(x => x.id !== v.id) : [v, ...l].slice(0, 300);
    try { localStorage.setItem(CHAVE, JSON.stringify(nova)); } catch { avisar('Este navegador não deixou salvar a vaga.', true); return; }
    setSalvas(nova); avisar(tinha ? 'Vaga removida das salvas.' : 'Vaga salva neste navegador.');
  }, [avisar]);
  const v = useMemo(() => ({ salvas, salvar, avisar }), [salvas, salvar, avisar]);
  return <C.Provider value={v}>{children}<div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-50 grid justify-items-center gap-2 sm:inset-x-auto sm:right-6 sm:justify-items-end">{avisos.map(a => <p key={a.id} className={`pointer-events-auto max-w-md rounded-lg px-4 py-3 font-medium shadow-xl ${a.erro ? 'bg-erro-f text-erro' : 'bg-mar text-claro ring-1 ring-white/20'}`}>{a.texto}</p>)}</div></C.Provider>;
}
