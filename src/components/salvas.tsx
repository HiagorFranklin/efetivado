'use client';
import Link from 'next/link';
import { useApp } from './contexto';
import { Vazio, botao } from './ui';
import { VagaCard } from './vaga-card';
export function Salvas() {
  const { salvas } = useApp();
  return salvas.length ? <div className="grid gap-3">{salvas.map(v => <VagaCard key={v.id} v={v} />)}</div>
    : <Vazio titulo="Nenhuma vaga salva" acao={<Link href="/vagas/?pais=BR" className={botao()}>Buscar vagas</Link>}>Use o marcador no canto de cada vaga para guardá-la aqui.</Vazio>;
}
