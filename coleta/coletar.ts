// Consulta as fontes autorizadas e grava public/dados/vagas.json. Roda no GitHub Actions a cada 8 horas.
import { mkdirSync, writeFileSync } from 'node:fs';
import { desempacotar, empacotar, type EstadoFonte, type Pacote, type VagaPacote } from '../src/lib/vagas/pacote';
import { FONTES, QUADROS_INICIAIS } from './fontes';
import { montar, repetidas } from './montar';

const VALIDADE = 3 * 864e5; // quanto tempo vale o resultado anterior de uma fonte que falhou
const agora = Date.now(), fontes: Record<string, EstadoFonte> = {}, por: Record<string, VagaPacote[]> = {};

/** O que está no ar hoje: serve de reserva quando uma fonte não responde. */
async function anterior(): Promise<Pacote | null> {
  if (!process.env.ANTERIOR_URL) return null;
  try { const r = await fetch(process.env.ANTERIOR_URL, { signal: AbortSignal.timeout(60000) }); const p = r.ok ? await r.json() as Pacote : null; return p?.versao === 1 ? p : null; } catch { return null; }
}
const ant = await anterior(), antigas = ant ? desempacotar(ant, agora) : [];
const so = process.env.SO?.split(',');
const fila = FONTES.filter(f => !so || so.includes(f.id));
await Promise.all([0, 1, 2].map(async () => {
  for (let f = fila.shift(); f; f = fila.shift()) {
    const ini = Date.now(), velho = ant?.fontes[f.id], guardadas = velho?.em && agora - velho.em < VALIDADE ? antigas.filter(v => v.fonte === f!.id) : [];
    try {
      // `true`: na versão pública não pedimos o anúncio completo de cada vaga, só a lista
      const { vagas, falhas = [] } = await f.buscar(QUADROS_INICIAIS[f.id] ?? [], () => true), novas = montar(f.id, vagas, agora);
      if (!novas.length) throw new Error('nenhuma vaga válida');
      // Agregador que parou no meio: completa com o que já estava no ar
      const parcial = !f.completa && falhas.length > 0 && guardadas.length > 0, ids = new Set(novas.map(v => v.id));
      por[f.id] = parcial ? [...novas, ...guardadas.filter(v => !ids.has(v.id))] : novas;
      fontes[f.id] = { n: 0, em: parcial ? velho!.em : agora, falhas: falhas.length };
      console.log(`${f.id}: ${novas.length} vagas em ${Math.round((Date.now() - ini) / 1000)} s`, falhas.length ? `avisos: ${falhas.slice(0, 5).join(' | ')}` : '');
    } catch (e) {
      por[f.id] = guardadas; fontes[f.id] = { n: 0, em: guardadas.length ? velho!.em : null, falhas: 1 };
      console.warn(`${f.id}: falhou (${(e as Error).message}); ${guardadas.length} vagas mantidas da coleta anterior`);
    }
  }
}));
const todas = Object.values(por).flat(), dup = repetidas(todas), finais = todas.filter(v => !dup.has(v.id)).sort((a, b) => (b.data ?? 0) - (a.data ?? 0));
for (const v of finais) fontes[v.fonte].n++;
const br = finais.filter(v => v.locais.some(l => l.pais === 'BR')).length;
console.log(`Total: ${finais.length} vagas, ${br} no Brasil ou abertas ao Brasil (${dup.size} repetidas fora)`);
// Uma coleta muito menor que a anterior indica problema: melhor manter o site como está
if (!so && (finais.length < 2000 || (antigas.length && finais.length < antigas.length * .5))) { console.error('Poucas vagas: nada foi gravado.'); process.exit(1); }
mkdirSync('public/dados', { recursive: true });
writeFileSync('public/dados/vagas.json', JSON.stringify(empacotar(finais, fontes, agora)));
process.exit(0);
