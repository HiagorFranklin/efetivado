import type { Metadata } from 'next';
import { Pagina } from '@/components/moldura';
import { Salvas } from '@/components/salvas';
import { Titulo } from '@/components/ui-servidor';
export const metadata: Metadata = { title: 'Vagas salvas' };
export default function P() { return <Pagina className="max-w-[860px]"><Titulo sub="Ficam só neste navegador. Se você limpar os dados dele ou trocar de aparelho, elas não aparecem. Uma vaga salva pode já ter fechado.">Vagas salvas</Titulo><Salvas /></Pagina>; }
