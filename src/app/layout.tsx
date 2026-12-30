import '@fontsource-variable/archivo/wdth.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Provedor } from '@/components/contexto';
import { Moldura } from '@/components/moldura';
const TITULO = 'Efetivado: vagas de emprego no Brasil e no mundo', site = process.env.SITE_URL ?? 'http://localhost:4320';
export const metadata: Metadata = { metadataBase: new URL(site), title: { default: TITULO, template: '%s | Efetivado' }, description: 'Vagas de emprego reais, de várias fontes, em um só lugar. Busque por cargo, cidade ou no mapa e vá direto ao anúncio.',
  openGraph: { siteName: 'Efetivado', type: 'website', locale: 'pt_BR', images: [{ url: `${site}/divulgacao.png`, width: 1200, height: 630, alt: TITULO }] }, twitter: { card: 'summary_large_image' } };
export const viewport: Viewport = { themeColor: '#090b1e' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR" data-tema="escuro" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('tema')}catch(e){}document.documentElement.dataset.tema=t||'escuro'" }} /></head>
    <body><Provedor><Moldura>{children}</Moldura></Provedor></body></html>;
}
