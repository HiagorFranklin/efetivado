import type { Metadata } from 'next';
import { BuscadorDaUrl } from '@/components/da-url';
import { Pagina } from '@/components/moldura';
import { Titulo } from '@/components/ui-servidor';
export const metadata: Metadata = { title: 'Buscar vagas' };
export default function P() { return <Pagina><Titulo>Buscar vagas</Titulo><BuscadorDaUrl /></Pagina>; }
