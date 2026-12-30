import { norm, buscarLugares, nomeLocal, resolver } from './geo';
import type { Local, Vaga } from './tipos';

/** Cada termo vira um grupo de alternativas; os anúncios vêm em vários idiomas. */
export type Termo = string[];
const GRUPOS = [
  'desenvolvedor,desenvolvedora,developer,programador,programadora,entwickler,software engineer,engenheiro de software,engenheira de software', 'engenheiro,engenheira,engineer,ingenieur', 'engenharia,engineering', 'analista,analyst', 'dados,data',
  'cientista,scientist', 'gerente,manager', 'coordenador,coordenadora,coordinator', 'vendas,vendedor,vendedora,sales,vertrieb,account executive', 'atendimento,customer service,customer support,kundenservice', 'suporte,support', 'contador,contadora,contabilidade,accountant,accounting,buchhalter', 'financeiro,financas,finance',
  'recrutador,recrutadora,recruiter,talent acquisition', 'recursos humanos,rh,human resources,people operations', 'advogado,advogada,juridico,lawyer,counsel,legal', 'enfermeiro,enfermeira,nurse,pflege', 'medico,medica,physician,arzt', 'professor,professora,teacher,lehrer', 'motorista,driver,fahrer', 'logistica,logistics,logistik',
  'compras,procurement,buyer', 'produto,product', 'projetos,projeto,project', 'seguranca,security', 'infraestrutura,infrastructure', 'redes,network', 'designer,design', 'redator,redatora,copywriter,writer', 'conteudo,content', 'assistente,assistant', 'administrativo,administrativa,administrative,office', 'estagio,estagiario,intern,internship,praktikum,werkstudent', 'senior,sr', 'junior,jr', 'operacoes,operations', 'cozinheiro,cozinheira,chef,cook,koch', 'tecnico,tecnica,technician,techniker', 'qualidade,quality,qa', 'consultor,consultora,consultant,berater', 'negocios,business', 'tradutor,tradutora,translator',
  'ti,information technology,it', 'ia,ai,inteligencia artificial,artificial intelligence', 'aprendizado de maquina,machine learning', 'arquiteto,arquiteta,architect',
].map(g => g.split(','));
const DE = new Map<string, string[]>(); for (const g of GRUPOS) for (const p of g) if (!DE.has(p)) DE.set(p, g);
export const VAZIAS = new Set('de da do das dos em no na nos nas para por com e ou a o as os um uma que vaga vagas emprego empregos trabalho oportunidade oportunidades quero procuro busco preciso me mostre jobs job in for the and of area cargo como ganhe ganha ganhar ganhando pague paga pagar pagando salario trabalhar trabalhando'.split(' '));
const CURTOS = 5; // termos curtos só casam como palavra inteira: "ti" não pode achar "marketing"

const forma = (x: string) => x.length < CURTOS || x.includes(' ') ? ` ${x} ` : ` ${x}`;
export function termosDe(q: string): Termo[] {
  const ps = norm(q).split(' ').filter(Boolean), r: Termo[] = [];
  for (let i = 0; i < ps.length; i++) {
    let usado = 0;
    for (const n of [3, 2, 1]) { const dita = ps.slice(i, i + n).join(' '), g = i + n <= ps.length && DE.get(dita); if (g) { r.push([...new Set([dita, ...g].map(forma))]); usado = n; break; } }
    if (usado) { i += usado - 1; continue; }
    if (!VAZIAS.has(ps[i])) r.push([forma(ps[i])]);
  }
  return r;
}
/** Relevância: a palavra que a pessoa digitou (t[0]) vale mais que um sinônimo; título vale mais que profissão, empresa e competências; vaga nova desempata. */
export function pontos(v: Vaga, termos: Termo[], agora: number): number {
  let p = 0;
  for (const t of termos) { if (v.tituloN.includes(t[0])) p += 9; else if (t.some(x => v.tituloN.includes(x))) p += 5; else p += 1; }
  if (termos.length && termos.every(t => t.some(x => v.tituloN.includes(x)))) p += 3;
  const dias = v.data ? (agora - v.data) / 864e5 : 90;
  return p + Math.max(0, 3 - dias / 15);
}

function lugar(nome: string): Pick<Local, 'pais' | 'estado' | 'cidade' | 'lat' | 'lon'> | null {
  const l = buscarLugares(nome, 3).find(l => norm(l.nome) === nomeLocal(nome) || norm(l.nome) === nome);
  if (l) return { pais: l.pais, estado: l.estado ?? null, cidade: l.tipo === 'cidade' ? l.nome : null, lat: l.lat, lon: l.lon };
  const r = resolver(nome); return r.length === 1 && r[0].pais ? r[0] : null; // estados e nomes em português
}
const NIVEL: [RegExp, string][] = [[/ (estagio|estagiari[oa]|trainee|intern|internship) /, 'estagio'], [/ (junior|jr|iniciante|primeiro emprego) /, 'junior'], [/ pleno /, 'pleno'], [/ (senior|sr|especialista) /, 'senior'], [/ (lideranca|lider|diretora?|coordenadora?) /, 'lideranca']];
const MODO: [RegExp, string][] = [[/ (remot[oa]s?|home office|de casa|a distancia|remote) /, 'remoto'], [/ (hibrid[oa]s?|hybrid) /, 'hibrido'], [/ (presencia(l|is)|on site) /, 'presencial']];
const CONTRATO: [RegExp, string][] = [[/ (meio periodo|part time) /, 'parcial'], [/ (tempo integral|periodo integral|full time) /, 'integral'], [/ (pj|freelancer?|temporari[oa]s?) /, 'temporario']];
const MOEDA: [RegExp, string][] = [[/ (dolar(es)?|usd) /, 'USD'], [/ (euros?|eur) /, 'EUR'], [/ (libras?|gbp) /, 'GBP'], [/ (reais|brl) /, 'BRL']];

/**
 * Lê uma frase como "desenvolvedor python sênior remoto acima de 8 mil reais em Curitiba".
 * Usa regras fixas, sem serviço externo; o que não for reconhecido continua como palavra-chave.
 */
export function interpretar(frase: string): Record<string, string> {
  const r: Record<string, string> = {};
  // Valores são lidos antes de normalizar, para não perder pontos e cifrões
  let bruto = ` ${frase.slice(0, 200).toLowerCase()} `;
  const val = bruto.match(/(acima de|a partir de|mais de|mínimo de|minimo de|pelo menos|ganhando|até|ate|no máximo|no maximo|abaixo de)?\s*(r\$|us\$|€|£|\$)?\s*(\d[\d.,]*)\s*(mil|k)?\s*(reais|d[óo]lares|euros|libras|brl|usd|eur|gbp)?(\s*(por|ao|\/)\s*(m[êe]s|ano))?/g)?.map(m => m).find(m => /(r\$|us\$|€|£|\$|mil|reais|d[óo]lar|euro|libra|acima de|a partir de|mais de)/.test(m));
  if (val) {
    const mm = val.match(/(\d[\d.,]*)\s*(mil|k)?/)!; let n = Number(mm[1].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.').replace(/[.,]$/, '')); if (mm[2]) n *= 1000; if (/ano/.test(val)) n /= 12;
    if (n >= 100) {
      const m = /us\$|(^|[^r])\$|d[óo]lar|usd/.test(val) && !/r\$/.test(val) ? 'USD' : /€|euro|eur/.test(val) ? 'EUR' : /£|libra|gbp/.test(val) ? 'GBP' : 'BRL';
      r.moeda = m; r[/(até|ate|máximo|maximo|abaixo)/.test(val) ? 'smax' : 'smin'] = String(Math.round(n)); bruto = bruto.replace(val, ' ');
    }
  }
  let t = ` ${norm(bruto)} `;
  const tirar = (re: RegExp) => { t = t.replace(new RegExp(re.source, 'g'), ' ').replace(/ +/g, ' '); };
  const marcar = (k: string, l: [RegExp, string][]) => { const a = l.filter(([re]) => re.test(t)); if (a.length) r[k] = a.map(x => x[1]).join(','); for (const [re] of a) tirar(re); };
  marcar('modo', MODO); marcar('nivel', NIVEL); marcar('contrato', CONTRATO);
  if (!r.moeda) { const m = MOEDA.find(([re]) => re.test(t)); if (m) { r.moeda = m[1]; tirar(m[0]); } }
  for (const [re, d] of [[/ (de )?(hoje|ultimas 24 horas) /, '1'], [/ (publicad[oa]s )?(n?ess?t?a|da|na|ultima) semana /, '7'], [/ (publicad[oa]s )?(n?ess?t?e|do|no|ultimo) mes /, '30'], [/ (recentes?|novas) /, '7']] as [RegExp, string][]) if (re.test(t)) { r.dias = d; tirar(re); break; }
  const km = t.match(/ (\d{1,4}) ?km /); if (km) { r.raio = km[1]; t = t.replace(/ (num raio de |ate |a )?\d{1,4} ?km( de| do| da| em)? /, ' em '); }
  // "em <lugar>", "no <lugar>": aceita o maior nome que corresponda exatamente a um lugar conhecido
  const ps = t.trim().split(' ');
  busca: for (let i = 0; i < ps.length; i++) for (let n = Math.min(4, ps.length - i); n; n--) {
    const nome = ps.slice(i, i + n).join(' '), prep = i > 0 && /^(em|no|na|nos|nas|perto|proximo|in)$/.test(ps[i - 1]), tudo = ps.length === n;
    if (nome.length < 4 || DE.has(nome)) continue;
    const l = lugar(nome); if (!l || (l.cidade || l.estado ? !prep && !tudo : false)) continue;
    r.pais = l.pais!; if (l.estado) r.estado = l.estado;
    if (l.cidade) { r.cidade = l.cidade; if (r.raio) { r.lat = String(l.lat); r.lon = String(l.lon); } }
    ps.splice(prep ? i - 1 : i, n + (prep ? 1 : 0)); if (/^(no|na|do|da|de)$/.test(ps[i - 1] ?? '')) ps.splice(i - 1, 1); break busca;
  }
  if (r.raio && !r.lat) delete r.raio;
  const q = ps.filter(p => p && !VAZIAS.has(p) && !/^(perto|proximo|ganhando|salario|pagando|mes|reais)$/.test(p)).join(' ');
  if (q) r.q = q;
  return r;
}
