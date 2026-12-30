// Agências do Trabalhador do Espírito Santo: dados abertos do governo do estado, licença CC-BY.
// https://dados.es.gov.br/dataset/vagas-de-emprego (lido em 30/12/2026)
import { resolver } from './geo';
import { limparHtml } from './texto';
import { SEM_EMPRESA, type Bruta } from './tipos';

const PACOTE = 'https://dados.es.gov.br/api/3/action/package_show?id=vagas-de-emprego';
/** Cada agência atualiza a própria planilha; a que parou de atualizar não prova que a vaga continua aberta. */
export const VALIDADE_DIAS = 14;
/** Cidades com agência que faltam na nossa base (coordenadas da GeoNames). */
const CIDADES: Record<string, [number, number]> = { Cariacica: [-20.26389, -40.42], Anchieta: [-20.80583, -40.64556] };
const DIA = 864e5, UA = 'efetivado/1.0';

/** CSV com aspas, vírgulas e quebras de linha dentro do campo. */
export function lerCsv(t: string): Record<string, string>[] {
  const linhas: string[][] = []; let campo = '', linha: string[] = [], aspas = false;
  t = t.replace(/^\uFEFF/, ''); const sep = (t.split('\n', 1)[0].match(/;/g)?.length ?? 0) > (t.split('\n', 1)[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) { if (c !== '"') campo += c; else if (t[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
    else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const [topo = [], ...resto] = linhas, nomes = topo.map(x => x.trim());
  return resto.filter(l => l.some(x => x.trim())).map(l => Object.fromEntries(nomes.map((n, i) => [n, (l[i] ?? '').trim()])));
}

/** A planilha só traz a data em que foi atualizada, então a data de publicação fica sem informação. */
export function lerEspiritoSanto(l: Record<string, string>, pagina: string, agora = Date.now()): Bruta | null {
  const titulo = limparHtml(l.VAGA), cod = l['CÓDIGO DA VAGA'], posto = limparHtml(l.posto), m = l.dataAtualizacao?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!titulo || !/^\d+$/.test(cod ?? '') || !posto || !m) return null;
  const dia = Date.UTC(+m[3], +m[1] - 1, +m[2]); // mês/dia/ano
  if (!(agora - dia <= VALIDADE_DIAS * DIA) || dia > agora + DIA) return null;
  const n = Number(l.QUANTIDADE) || 1, br = `${String(+m[2]).padStart(2, '0')}/${String(+m[1]).padStart(2, '0')}/${m[3]}`;
  const c = CIDADES[posto], locais = resolver(`${posto}, Espírito Santo, Brasil`, 'BR').map(x => c && !x.cidade ? { ...x, cidade: posto, lat: c[0], lon: c[1] } : x);
  return {
    id: `es:${posto.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '')}:${cod}`, titulo, empresa: SEM_EMPRESA, url: pagina, data: null, expira: dia + VALIDADE_DIAS * DIA,
    localTexto: `${posto}, Espírito Santo`, locais: locais.length ? locais : resolver('Espírito Santo, Brasil', 'BR'), modo: null,
    descricao: [`Para se candidatar, procure a Agência do Trabalhador (Sine) de ${posto} e informe o código ${cod}.`, `${n} ${n === 1 ? 'vaga' : 'vagas'}. Lista da agência atualizada em ${br}.`,
      l['EXIGÊNCIA DE ESCOLARIZAÇÃO'] && `Escolaridade: ${limparHtml(l['EXIGÊNCIA DE ESCOLARIZAÇÃO'])}.`, l['EXIGÊNCIA DE QUALIFICAÇÃO'] && `Exigência: ${limparHtml(l['EXIGÊNCIA DE QUALIFICAÇÃO'])}.`, limparHtml(l['DESCRIÇÃO DA VAGA'])].filter(Boolean).join('\n\n'),
  };
}

export async function espiritoSanto(): Promise<{ vagas: Bruta[]; falhas: string[] }> {
  const pegar = async (u: string) => { const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
  const j = await (await pegar(PACOTE)).json(), vagas: Bruta[] = [], falhas: string[] = [];
  for (const r of j?.result?.resources ?? []) {
    if (!/csv/i.test(r.format ?? '') || !/^https:\/\/dados\.es\.gov\.br\//.test(r.url ?? '')) continue;
    if (Date.now() - Date.parse(`${r.last_modified ?? r.created}Z`) > (VALIDADE_DIAS + 1) * DIA) continue; // planilha parada
    try { for (const l of lerCsv(await (await pegar(r.url)).text())) { const v = lerEspiritoSanto(l, `https://dados.es.gov.br/dataset/vagas-de-emprego/resource/${r.id}`); if (v) vagas.push(v); } }
    catch (e) { falhas.push(`${r.name}: ${(e as Error).message}`); }
  }
  if (!vagas.length && falhas.length) throw new Error(falhas[0]);
  return { vagas, falhas };
}
