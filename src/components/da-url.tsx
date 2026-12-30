'use client';
import { useEffect, useState } from 'react';
import { Buscador } from './buscador';
import { Explorador, type F } from './explorador';
/** As páginas são arquivos prontos, então os filtros do endereço só são lidos no navegador. */
function useUrl() { const [f, setF] = useState<F>(); useEffect(() => setF(Object.fromEntries(new URLSearchParams(location.search))), []); return f; }
export function BuscadorDaUrl() { const f = useUrl(); return f ? <Buscador inicial={f} /> : <div className="esqueleto h-16" />; }
export function MapaDaUrl() { const f = useUrl(); return f ? <Explorador completo inicial={f} /> : <div className="h-[70vh] bg-mar" />; }
