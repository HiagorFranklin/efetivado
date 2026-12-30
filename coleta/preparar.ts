// Arquivos fixos do site: biblioteca do mapa, contornos dos países e nomes de lugares.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { PAISES, estados, porNumero } from './geo';
const req = createRequire(import.meta.url);
mkdirSync('public/vendor/maplibre', { recursive: true }); mkdirSync('public/dados', { recursive: true });
for (const f of ['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css']) cpSync(`node_modules/maplibre-gl/dist/${f}`, `public/vendor/maplibre/${f}`);

type Anel = number[][];
const topo = req('world-atlas/countries-50m.json') as Topology<{ countries: GeometryCollection<{ name: string }> }>, fc = feature(topo, topo.objects.countries);
// Anéis que cruzam o meridiano 180 continuam além dele, em vez de riscar o mapa de ponta a ponta
const anel = (r: Anel): Anel => { let d = 0; return r.map(([x, y], i) => { if (i) { const s = x - r[i - 1][0]; if (s > 180) d -= 360; else if (s < -180) d += 360; } return [Math.round((x + d) * 1e2) / 1e2, Math.round(y * 1e2) / 1e2]; }); };
const russia = (p: Anel[]) => { const q = p.map(anel); return q[0].every(c => c[0] <= -168) ? q.map(r => r.map(([x, y]) => [x + 360, y])) : q; };
writeFileSync('public/dados/mundo.geojson', JSON.stringify({ type: 'FeatureCollection', features: fc.features.flatMap(f => {
  const code = f.properties.name === 'Kosovo' ? 'XK' : porNumero.get(String(f.id)), g = f.geometry; if (!code || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) return [];
  return [{ type: 'Feature', properties: { code, nome: PAISES.get(code)!.nome }, geometry: { type: 'MultiPolygon', coordinates: (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => code === 'RU' ? russia(p) : p.map(anel)) } }];
}) }));
type Cidade = { name: string; country: string; adminCode: string; population: number; loc: { coordinates: [number, number] } };
const br = (req('all-the-cities') as Cidade[]).filter(c => c.country === 'BR' && c.population >= 15000).sort((a, b) => b.population - a.population).map(c => [c.name, `BR.${c.adminCode}`, c.loc.coordinates[1], c.loc.coordinates[0]]);
writeFileSync('public/dados/lugares.json', JSON.stringify({ paises: [...PAISES.values()], estados: { ...Object.fromEntries(estados), 'BR.07': 'Distrito Federal' }, cidades: br }));
console.log(`Lugares: ${PAISES.size} países, ${estados.size} estados, ${br.length} cidades do Brasil`);
