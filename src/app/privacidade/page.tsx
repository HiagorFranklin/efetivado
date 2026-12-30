import type { Metadata } from 'next';
import { Pagina } from '@/components/moldura';
import { Titulo } from '@/components/ui-servidor';
export const metadata: Metadata = { title: 'Privacidade' };
export default function P() {
  return <Pagina className="max-w-[760px]"><Titulo sub="Este site não tem cadastro e não guarda dados seus.">Privacidade</Titulo><div className="grid gap-6 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl">
    <section><h2>Suas buscas</h2><p>A busca, os filtros e o mapa funcionam dentro do seu navegador. O que você procura não é enviado para nós.</p></section>
    <section><h2>O que fica no seu aparelho</h2><p>As vagas salvas e a escolha de tema claro ou escuro ficam guardadas no seu navegador. Para apagar, limpe os dados do site nas configurações dele. Não usamos cookies, anúncios nem contagem de visitas.</p></section>
    <section><h2>Perto de mim</h2><p>Se você tocar em “Perto de mim”, o navegador pede sua permissão. A localização é arredondada e aparece no endereço da página, para o filtro funcionar. Evite compartilhar esse link se não quiser mostrar a região onde você está.</p></section>
    <section><h2>Outros serviços</h2><p>O site fica hospedado no GitHub, e o fundo do mapa vem do OpenFreeMap. Como em qualquer site, os dois recebem seu endereço de internet (IP) para entregar as páginas. Ao abrir uma vaga, valem as regras do site do anúncio.</p></section></div></Pagina>;
}
