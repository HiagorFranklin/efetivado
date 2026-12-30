import Link from 'next/link';
import { Pagina } from '@/components/moldura';
import { Titulo, botao } from '@/components/ui-servidor';
export default function N() { return <Pagina><Titulo sub="O endereço pode ter mudado ou a vaga pode ter saído da nossa base.">Página não encontrada</Titulo><Link href="/vagas/?pais=BR" className={botao()}>Buscar vagas</Link></Pagina>; }
