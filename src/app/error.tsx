'use client';
import { Pagina } from '@/components/moldura';
import { Botao, Titulo } from '@/components/ui';
export default function E({ reset }: { reset: () => void }) { return <Pagina><Titulo sub="Tente de novo. Se continuar, volte mais tarde.">Esta página não carregou</Titulo><Botao onClick={reset}>Tentar de novo</Botao></Pagina>; }
