// Geocodificação offline: transforma "São Paulo, SP" ou "US-CA-Menlo Park" em
// país/estado/cidade com coordenadas, usando a base GeoNames. Quando o texto é
// ambíguo e nada o esclarece, devolve menos precisão em vez de adivinhar.
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Local, Modo } from './tipos';

type Cidade = { cityId: number; name: string; altName: string; country: string; adminCode: string; population: number; loc: { coordinates: [number, number] } };
type PaisBruto = { cca2: string; cca3: string; ccn3: string; region: string; subregion: string; latlng: [number, number]; name: { common: string; official: string }; translations: Record<string, { common: string } | undefined> };
export type Pais = { code: string; nome: string; cont: string | null; lat: number; lon: number };
type Sigla = { pais: string; estado: string | null };
type Parte = { b: string; n: string; sig: Sigla[]; pais: string | null; est: string[]; cid: Cidade[] };

const req = createRequire(path.join(process.cwd(), 'package.json'));
const cidadesBrutas: Cidade[] = req('all-the-cities');
const admin1: { code: string; name: string }[] = req('cities.json/admin1.json');
const paisesBrutos: PaisBruto[] = req('world-countries');

const nomePt = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
export const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss').replace(/ø/gi, 'o').replace(/ł/gi, 'l').toLowerCase().replace(/[.'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export const CONTINENTES: Record<string, string> = { AF: 'África', AS: 'Ásia', EU: 'Europa', NA: 'América do Norte e Central', SA: 'América do Sul', OC: 'Oceania' };
const contDe = (p: PaisBruto): string | null => p.region === 'Americas' ? (p.subregion === 'South America' ? 'SA' : 'NA')
  : ({ Africa: 'AF', Asia: 'AS', Europe: 'EU', Oceania: 'OC' } as Record<string, string>)[p.region] ?? null;

export const PAISES = new Map<string, Pais>();
export const porNumero = new Map<string, string>();
const nomePais = new Map<string, string>();
for (const p of paisesBrutos) {
  if (p.cca2 === 'AQ') continue;
  PAISES.set(p.cca2, { code: p.cca2, nome: nomePt.of(p.cca2) ?? p.name.common, cont: contDe(p), lat: p.latlng[0], lon: p.latlng[1] });
  if (p.ccn3) porNumero.set(p.ccn3, p.cca2);
  for (const n of [p.name.common, p.name.official, p.translations.por?.common, nomePt.of(p.cca2), p.translations.deu?.common, p.cca3])
    if (n && !nomePais.has(norm(n))) nomePais.set(norm(n), p.cca2);
}
for (const [n, c] of Object.entries({ usa: 'US', us: 'US', 'united states of america': 'US', america: 'US', uk: 'GB', 'great britain': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', 'northern ireland': 'GB', uae: 'AE', 'south korea': 'KR', korea: 'KR', 'republic of korea': 'KR', holland: 'NL', 'the netherlands': 'NL', brasil: 'BR', 'hong kong sar': 'HK', 'hong kong': 'HK', turkey: 'TR', turkiye: 'TR', 'czech republic': 'CZ', czechia: 'CZ', 'viet nam': 'VN', russia: 'RU', macau: 'MO', 'ivory coast': 'CI', espana: 'ES', mexico: 'MX', nederland: 'NL', deutschland: 'DE', schweiz: 'CH', suisse: 'CH', osterreich: 'AT', italia: 'IT', polska: 'PL', sverige: 'SE', danmark: 'DK', norge: 'NO', belgie: 'BE', belgique: 'BE', ksa: 'SA' })) nomePais.set(n, c);
// Siglas de três letras que também são palavras comuns
for (const s of ['and', 'can', 'per', 'mar', 'nor', 'est', 'ita', 'dom', 'com', 'mac', 'cub', 'guy', 'fin', 'pan', 'ben', 'mus']) nomePais.delete(s);

export const estados = new Map<string, string>(); // "US.CA" -> nome
const nomeEstado = new Map<string, string[]>(); // nome -> [códigos]
for (const a of admin1) {
  estados.set(a.code, a.name);
  const n = norm(a.name).replace(/^(state of|provincia de|estado de|region of) /, '');
  if (!nomeEstado.has(n)) nomeEstado.set(n, []);
  nomeEstado.get(n)!.push(a.code);
}
const apelidoEstado = { bavaria: 'DE.02', bayern: 'DE.02', nrw: 'DE.07', quebec: 'CA.10', 'new south wales': 'AU.02', nsw: 'AU.02', 'sao paulo': 'BR.27', 'distrito federal': 'BR.07' };
for (const [n, c] of Object.entries(apelidoEstado)) nomeEstado.set(n, [c]);
export const nomeDoEstado = (c: string | null) => (c && estados.get(c)) || null;

const UF: Record<string, string> = { AC: '01', AL: '02', AP: '03', AM: '04', BA: '05', CE: '06', DF: '07', ES: '08', GO: '29', MA: '13', MT: '14', MS: '11', MG: '15', PA: '16', PB: '17', PR: '18', PE: '30', PI: '20', RJ: '21', RN: '22', RS: '23', RO: '24', RR: '25', SC: '26', SP: '27', SE: '28', TO: '31' };
const PROV: Record<string, string> = { AB: '01', BC: '02', MB: '03', NB: '04', NL: '05', NS: '07', ON: '08', PE: '09', QC: '10', SK: '11' };

const APELIDO_CIDADE: Record<string, string> = { nyc: 'new york city', 'new york': 'new york city', sf: 'san francisco', washingtondc: 'washington dc', bangalore: 'bengaluru', munchen: 'munich', muenchen: 'munich', cologne: 'koln', koeln: 'koln', nuremberg: 'nurnberg', dusseldorf: 'dusseldorf', duesseldorf: 'dusseldorf', frankfurt: 'frankfurt am main', gurugram: 'gurgaon', 'mexico df': 'mexico city', cdmx: 'mexico city', 'ciudad de mexico': 'mexico city', roma: 'rome', milano: 'milan', lisboa: 'lisbon', warszawa: 'warsaw', wien: 'vienna', praha: 'prague', brussel: 'brussels', bruxelles: 'brussels', bombay: 'mumbai', 'tel aviv': 'tel aviv', geneve: 'geneva', hannover: 'hannover', copenhagen: 'copenhagen', kobenhavn: 'copenhagen', goteborg: 'goteborg', gothenburg: 'goteborg' };
const cidades = new Map<string, Cidade[]>();
for (const c of cidadesBrutas) {
  if (c.population > 0 && c.population < 1000) continue;
  for (const n of new Set([norm(c.name), norm(c.altName)])) {
    if (n.length < 3) continue;
    if (!cidades.has(n)) cidades.set(n, []);
    cidades.get(n)!.push(c);
  }
}
for (const l of cidades.values()) l.sort((a, b) => b.population - a.population);

const REGIOES: Record<string, string> = { europe: 'EU', eu: 'EU', europa: 'EU', 'european union': 'EU', africa: 'AF', asia: 'AS', 'south america': 'SA', 'north america': 'NA', oceania: 'OC' };
const RUIDO = /\b(remote|remoto|remota|hybrid|hibrido|hybrido|on ?site|onsite|in office|office based|home based|homeoffice|home office|office|hq|headquarters|flex|distributed|select locations|fully|metropolitan area|metro area|bay area|greater|area|any(where)?|worldwide|global|multiple locations?|blank|based|within|only|offices?|friendly|travel required|roles|job|all|in|or|e|and)\b/g;

export function modalidade(texto: unknown): Modo | null {
  const t = norm(texto);
  if (/\b(hybrid|hibrido|hybrido)\b/.test(t)) return 'hibrido';
  if (/\b(remote|remoto|remota|home based|distributed|homeoffice|home office|anywhere|worldwide)\b/.test(t)) return 'remoto';
  if (/\b(on ?site|office based|in office|presencial)\b/.test(t)) return 'presencial';
  return null;
}

const local = (c: Cidade): Local => ({
  pais: c.country, estado: estados.has(`${c.country}.${c.adminCode}`) ? `${c.country}.${c.adminCode}` : null,
  cidade: c.name, lat: c.loc.coordinates[1], lon: c.loc.coordinates[0], cont: PAISES.get(c.country)?.cont ?? null,
});
const soPais = (p: string): Local => ({ pais: p, estado: null, cidade: null, lat: null, lon: null, cont: PAISES.get(p)?.cont ?? null });

function siglas(bruto: string): Sigla[] {
  const s = bruto.trim();
  if (!/^[A-Z]{2}$/.test(s)) return [];
  const r: Sigla[] = [];
  if (estados.has(`US.${s}`)) r.push({ pais: 'US', estado: `US.${s}` });
  if (PROV[s]) r.push({ pais: 'CA', estado: `CA.${PROV[s]}` });
  if (UF[s]) r.push({ pais: 'BR', estado: `BR.${UF[s]}` });
  if (PAISES.has(s)) r.push({ pais: s, estado: null });
  return r;
}

const cache = new Map<string, Local | Local[] | null>();
/** Resolve um único local. `dica` é um código ISO de país usado só para desempatar. */
export function resolverUm(texto: string, dica?: string): Local | Local[] | null {
  const k = `${dica ?? ''}|${texto}`;
  if (cache.has(k)) return cache.get(k)!;
  const r = calcular(texto, dica);
  if (cache.size > 50000) cache.clear();
  cache.set(k, r);
  return r;
}
function calcular(texto: string, dica?: string): Local | Local[] | null {
  // Hífen só separa quando há espaço ou no formato "US-CA-Cidade"
  let t = texto.replace(/washington,?\s*d\.?\s?c\b\.?/ig, 'Washingtondc, ').replace(/^([A-Z]{2})-(?:([A-Z]{2})-)?/, (_, a, b) => `${a}, ${b ? b + ', ' : ''}`);
  t = t.replace(/\s([A-Z]{2})$/, ', $1').replace(/([\s,])([A-Z]{2})\s+(USA?|United States|Canada|Brazil|Brasil)\b/g, '$1, $2, $3');
  const brutos = t.split(/,|\(|\)|\s[-–—]\s|:|\s-|-\s/).map(s => s.trim()).filter(Boolean);
  const partes: Parte[] = [], nova = (b: string, n: string): Parte => ({ b, n, sig: [], pais: null, est: [], cid: [] });
  for (const b of brutos) {
    const n = norm(b).replace(RUIDO, ' ').replace(/\s+/g, ' ').trim();
    // Nomes como "Bosnia and Herzegovina" perdem palavras na limpeza de ruído
    if (nomePais.has(norm(b))) partes.push(nova(b, norm(b))); else if (n) partes.push(nova(b, n));
  }
  if (!partes.length) return null;
  const paises = new Set<string>(), sig: Sigla[] = [], est = new Set<string>();
  for (const p of partes) {
    p.sig = siglas(p.b); sig.push(...p.sig);
    // "US" e "UK" são inequívocos; demais siglas de duas letras ficam como hipótese
    const pc = nomePais.get(p.n); if (pc) { p.pais = pc; }
    p.est = p.pais && p.pais !== 'GE' ? [] : nomeEstado.get(p.n) ?? [];
    p.cid = REGIOES[p.n] ? [] : cidades.get(APELIDO_CIDADE[p.n] ?? p.n) ?? [];
  }
  for (const p of partes) {
    // Geórgia: país ou estado americano, conforme o restante do texto
    if (p.pais === 'GE' && partes.some(o => o !== p && (o.pais === 'US' || o.cid.some(c => c.country === 'US' && c.adminCode === 'GA')))) { est.add('US.GA'); p.pais = null; continue; }
    if (p.pais) paises.add(p.pais);
  }
  for (const p of partes) for (const e of p.est) if (!paises.size || paises.has(e.slice(0, 2))) est.add(e);
  let melhor: { s: number; c: Cidade } | null = null;
  for (const p of partes) {
    if (p.pais && !['SG', 'LU', 'HK', 'MO', 'MC', 'KW', 'PA', 'GT', 'DJ', 'SM', 'MX'].includes(p.pais)) continue;
    if (p.pais === 'MX' && p.n === 'mexico') continue;
    for (const c of p.cid) {
      let s = Math.log10(c.population + 1), apoio = false;
      // "Ontario" e "California" são estados antes de serem cidades homônimas
      const adm = `${c.country}.${c.adminCode}`, homonimos = p.est.filter(e => !paises.size || paises.has(e.slice(0, 2)));
      if (homonimos.length && !homonimos.includes(adm) && !partes.some(o => o !== p && (o.est.includes(adm) || o.sig.some(x => x.estado === adm)))) continue;
      if (paises.size) { if (!paises.has(c.country)) continue; s += 5; apoio = true; }
      const cod = `${c.country}.${c.adminCode}`;
      const outroEst = partes.some(o => o !== p && o.est.includes(cod));
      if (outroEst) { s += 10; apoio = true; }
      const cs = sig.find(x => x.pais === c.country && (!x.estado || x.estado === cod));
      if (cs) { s += cs.estado ? 10 : 8; apoio = true; }
      if (dica && c.country === dica) { s += 6; apoio = true; }
      const rival = p.cid.find(o => o !== c)?.population ?? 0;
      if (!apoio && (sig.length || dica || c.population < 15000 || (c.population < 100000 && c.population < rival * 5))) continue;
      if (!melhor || s > melhor.s) melhor = { s, c };
    }
  }
  if (melhor) return local((melhor as { c: Cidade }).c);
  const e = [...est].filter(x => !dica || x.startsWith(dica));
  if (e.length === 1 || (e.length && dica)) return { ...soPais(e[0].slice(0, 2)), estado: e[0] };
  if (paises.size === 1) return soPais([...paises][0]);
  if (paises.size > 1) return [...paises].map(soPais);
  const est2 = sig.filter(x => x.estado), pp = sig.filter(x => !x.estado);
  // "Vandenberg, CA": lugar desconhecido seguido de sigla segue a convenção postal dos EUA
  const ult = partes.at(-1)!; const eua = ult.sig.find(x => x.pais === 'US');
  if (eua && partes.length > 1 && !dica && !/\(/.test(texto)) return { ...soPais('US'), estado: eua.estado };
  if (sig.length === 1) return { ...soPais(sig[0].pais), estado: sig[0].estado };
  if (dica && PAISES.has(dica)) return { ...soPais(dica), estado: est2.find(x => x.pais === dica)?.estado ?? null };
  if (pp.length === 1 && !est2.length) return soPais(pp[0].pais);
  for (const p of partes) if (REGIOES[p.n]) return { pais: null, estado: null, cidade: null, lat: null, lon: null, cont: REGIOES[p.n] };
  return null;
}

/** Resolve um texto que pode conter vários locais. */
export function resolver(texto: string | null | undefined, dica?: string): Local[] {
  if (!texto) return [];
  const saida = new Map<string, Local>();
  const por = String(texto).replace(/,\s*USA\s*,/g, ', USA;').split(/;|\||•|\/|\n|\sor\s|\sou\s/i).map(s => s.trim()).filter(Boolean);
  const add = (r: Local | Local[] | null) => { for (const x of [r].flat()) if (x) saida.set(`${x.pais}|${x.estado}|${x.cidade}|${x.cont}`, x); };
  for (const p of por) {
    const itens = p.split(',').map(s => s.trim()).filter(i => norm(i).replace(RUIDO, '').trim() || nomePais.has(norm(i)));
    // "Chicago, San Francisco, New York" ou "Brazil, Mexico, Chile": lista, não hierarquia
    if (itens.length > 1) {
      const todos = itens.map(i => resolverUm(i, dica)), rs = todos.filter((r): r is Local => !!r && !Array.isArray(r) && !!r.pais);
      const lista = rs.length === todos.length
        && (rs.every(r => r.cidade) && (itens.length > 2 || !nomePais.has(norm(itens[1]))) && new Set(rs.map(r => r.cidade)).size === rs.length
          || itens.every(i => nomePais.has(norm(i))) && new Set(rs.map(r => r.pais)).size === rs.length && !itens.some(i => /^(singapore|luxembourg|hong kong|panama)/i.test(i)));
      if (lista && !nomeEstado.has(norm(itens[1]))) { rs.forEach(add); continue; }
    }
    add(resolverUm(p, dica));
  }
  // Um local mais preciso torna redundante o registro genérico do mesmo país
  const l = [...saida.values()];
  return l.filter(x => !(x.pais && !x.estado && !x.cidade && l.some(y => y !== x && y.pais === x.pais)) && !(!x.pais && l.some(y => y.pais)));
}

/** Nomes em português de cidades cuja base usa o nome local ou inglês. */
const EM_PORTUGUES: Record<string, string> = { berlim: 'berlin', 'nova york': 'new york city', 'nova iorque': 'new york city', londres: 'london', lisboa: 'lisbon', munique: 'munich', toquio: 'tokyo', roma: 'rome', milao: 'milan', madri: 'madrid', genebra: 'geneve', zurique: 'zurich', viena: 'vienna', praga: 'prague', varsovia: 'warsaw', moscou: 'moscow', pequim: 'beijing', xangai: 'shanghai', 'cidade do mexico': 'mexico city', 'sao francisco': 'san francisco', hamburgo: 'hamburg', amsterda: 'amsterdam', bruxelas: 'brussels', copenhague: 'copenhagen', estocolmo: 'stockholm', atenas: 'athens', seul: 'seoul', singapura: 'singapore', nuremberg: 'nurnberg', turim: 'turin', florenca: 'florence', napoles: 'naples', edimburgo: 'edinburgh', bogota: 'bogota', toronto: 'toronto' };
export const nomeLocal = (n: string) => EM_PORTUGUES[n] ?? n;
export type Lugar = { tipo: 'pais' | 'cidade'; nome: string; pais: string; estado?: string | null; detalhe?: string; lat: number; lon: number };
export function buscarLugares(q: string, limite = 8): Lugar[] {
  const n = nomeLocal(norm(q)); if (n.length < 2) return [];
  const r: Lugar[] = [];
  for (const p of PAISES.values()) if (norm(p.nome).startsWith(n)) r.push({ tipo: 'pais', nome: p.nome, pais: p.code, lat: p.lat, lon: p.lon });
  const cs: Cidade[] = [];
  const alvo = APELIDO_CIDADE[n] ?? n;
  for (const [k, l] of cidades) if (k.startsWith(n) || k === alvo) cs.push(...l.slice(0, 3));
  cs.sort((a, b) => b.population - a.population);
  const vistos = new Set();
  for (const c of cs) {
    if (vistos.has(c.cityId)) continue; vistos.add(c.cityId);
    const x = local(c);
    r.push({ tipo: 'cidade', nome: c.name, estado: x.estado, detalhe: [nomeDoEstado(x.estado), PAISES.get(c.country)?.nome].filter(Boolean).join(', '), pais: c.country, lat: x.lat!, lon: x.lon! });
    if (r.length >= limite) break;
  }
  return r.slice(0, limite);
}

export function distanciaKm(a: number, b: number, c: number, d: number) {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
