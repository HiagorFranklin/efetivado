import type { Metadata } from 'next';
import { MapaDaUrl } from '@/components/da-url';
export const metadata: Metadata = { title: 'Mapa' };
export default function P() { return <><h1 className="sr-only">Mapa de oportunidades</h1><MapaDaUrl /></>; }
