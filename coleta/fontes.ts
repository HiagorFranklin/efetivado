// Fontes de vagas. Todas são APIs públicas documentadas. `completa` indica que a
// fonte devolve o inventário inteiro (essencial para medir evolução no tempo);
// os agregadores só entregam as vagas mais recentes.
import { resolver, modalidade, PAISES } from './geo';
import { limparHtml } from './texto';
import { espiritoSanto } from './espirito-santo';
import type { Bruta, Local, Modo, Salario } from './tipos';

// As respostas externas são lidas campo a campo e validadas na coleta
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;
export type Quadro = { slug: string; nome: string };
export type Resultado = { vagas: Bruta[]; falhas?: string[] };
export type Fonte = { id: string; nome: string; site: string; completa?: boolean; termos: string; /** Motivo de a fonte estar desligada por configuração, ou null. */ desligada?: () => string | null; /** `emDia` diz se a vaga já está salva nesta versão, para não pedir de novo o anúncio completo. */ buscar: (q: Quadro[], emDia: (id: string, versao: string) => boolean) => Promise<Resultado> };

const UA = 'efetivado-site/1.0';
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));
async function json(url: string, tentativas = 2): Promise<J> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
      return await r.json();
    } catch (x) {
      const e = x as Error & { status?: number };
      if (i >= tentativas - 1 || (e.status && e.status < 500 && e.status !== 429)) throw e;
      await espera(1500);
    }
  }
}

const ANUAL: Record<string, number> = { year: 1, annual: 1, yearly: 1, annually: 1, '1 year': 1, 'per-year-salary': 1, month: 12, monthly: 12, '1 month': 12, 'per-month-salary': 12, week: 52, weekly: 52, '1 week': 52, hour: 2080, hourly: 2080, '1 hour': 2080, 'per-hour-wage': 2080 };
/** Teto anual plausível: acima dele, a fonte quase sempre marcou um valor anual como mensal. */
const TETO: Record<string, number> = { BRL: 1.2e6, USD: 2e6, EUR: 2e6, GBP: 2e6, CAD: 2e6, AUD: 2e6, CHF: 2e6 };
/** Salário só existe quando valor, moeda e período vieram declarados pela fonte. */
export function salario(mi: unknown, ma: unknown, moeda: string | null | undefined, periodo: unknown): Salario | null {
  const f = ANUAL[String(periodo ?? '').toLowerCase()];
  const min = Number(mi) || Number(ma), max = Number(ma) || min;
  if (!f || !min || !moeda || !/^[A-Z]{3}$/.test(moeda) || max < min) return null;
  const s = { min: Math.round(min * f), max: Math.round(max * f), moeda };
  // Descarta período claramente errado na origem (ex.: valor mensal marcado como anual)
  if (max / min > 6 || s.max < 1200 || s.max > (TETO[moeda] ?? 2e9)) return null;
  return s;
}
const iso = (d: unknown): number | null => { const t = typeof d === 'number' ? (d < 1e12 ? d * 1000 : d) : Date.parse(String(d)); return Number.isFinite(t) && t <= Date.now() + 864e5 ? t : null; };

/** Páginas de vagas que acompanham o sistema. As que faltarem no banco entram na próxima coleta; as pausadas no painel administrativo continuam pausadas. */
const NOMES_GH: Record<string, string> = { hubspotjobs: 'HubSpot', razorpaysoftwareprivatelimited: 'Razorpay', xpinc: 'XP Inc.', c6bank: 'C6 Bank', stone: 'Stone', inter: 'Inter', okx: 'OKX', btgpactual: 'BTG Pactual', ifoodcarreiras: 'iFood', clara: 'Clara', gympass: 'Wellhub', arcoeducacao: 'Arco Educação', wppmedia: 'WPP Media', ilia: 'ília', theknotworldwide: 'The Knot Worldwide', bancopan: 'Banco PAN', exame: 'Exame | Saint Paul', rga: 'R/GA', rdsourcing: 'RD Station' };
export const QUADROS_INICIAIS: Record<string, Quadro[]> = {
  greenhouse: 'spacex anthropic stripe databricks cloudflare mongodb okx datadog verkada hellofresh samsara canonical elastic okta toast waymo brex celonis roblox gitlab robinhood coinbase stone airbnb affirm adyen c6bank intercom reddit figma lyft pinterest asana twilio xpinc epicgames dropbox inter quintoandar instacart monzo duolingo moniepoint ebanx vtex hubspotjobs discord jumia razorpaysoftwareprivatelimited cultureamp appen wise n26 trivago contentful wildlifestudios groww careem btgpactual capco agibank ifoodcarreiras clara monks gympass getnet arcoeducacao wppmedia sumup ilia theknotworldwide jusbrasil bancopan exame incognia rga agilize vitta rdsourcing'.split(' ').map(slug => ({ slug, nome: NOMES_GH[slug] ?? '' })),
  smartrecruiters: Object.entries({ AccorHotel: 'AccorHotel', Accor: 'Accor', BoschGroup: 'Bosch', Experian: 'Experian', ContinentalGroupSectorContiTech: 'ContiTech', Continental: 'Continental', QIMA: 'QIMA', Eurofins: 'Eurofins', TurnerTownsend: 'Turner & Townsend', SGS: 'SGS', SyngentaGroup: 'Syngenta', Wabtec: 'Wabtec', Veolia: 'Veolia', Expeditors: 'Expeditors', 'O-I': 'O-I', NielsenIQ: 'NielsenIQ', AngloAmericanDeBeersGroup: 'Anglo American', AveryDennison: 'Avery Dennison', Ubisoft2: 'Ubisoft', AbbVie: 'AbbVie', Freshworks: 'Freshworks', 'Bosch-HomeComfort': 'Bosch Home Comfort', Endava: 'Endava' }).map(([slug, nome]) => ({ slug, nome })),
  lever: Object.entries({ veeva: 'Veeva', palantir: 'Palantir', zoox: 'Zoox', paytm: 'Paytm', octoenergy: 'Octopus Energy', ninjavan: 'Ninja Van', ciandt: 'CI&T', matchgroup: 'Match Group', meesho: 'Meesho', jumpcloud: 'JumpCloud', swile: 'Swile', cred: 'CRED', neon: 'Neon', kavak: 'Kavak', binance: 'Binance', flashapp: 'Flash', bv: 'Banco BV', lalamove: 'Lalamove', minders: 'Minders', starkbank: 'Stark Bank' }).map(([slug, nome]) => ({ slug, nome })),
  teamtailor: [{ slug: 'leroymerlinbrasil', nome: 'Leroy Merlin' }, { slug: 'loft', nome: 'Loft' }, { slug: 'obramax', nome: 'Obramax' }],
  ashby: Object.entries({ openai: 'OpenAI', airwallex: 'Airwallex', snowflake: 'Snowflake', sierra: 'Sierra', ramp: 'Ramp', notion: 'Notion', cohere: 'Cohere', plaid: 'Plaid', supabase: 'Supabase', lovable: 'Lovable', elevenlabs: 'ElevenLabs', 'kraken.com': 'Kraken', replit: 'Replit', linear: 'Linear', synthesia: 'Synthesia', posthog: 'PostHog', quora: 'Quora', nubank: 'Nubank', tako: 'Tako', oyster: 'Oyster' }).map(([slug, nome]) => ({ slug, nome })),
};

async function emLote(itens: Quadro[], n: number, fn: (q: Quadro) => Promise<Bruta[]>): Promise<Resultado> {
  const fila = [...itens], ok: Bruta[] = [], falhas: string[] = [];
  await Promise.all(Array.from({ length: n }, async () => {
    while (fila.length) { const q = fila.shift()!; try { for (const v of await fn(q)) ok.push(v); } catch (e) { falhas.push(`${q.slug}: ${(e as Error).message}`); } }
  }));
  if (!ok.length) throw new Error(falhas[0] ?? 'nenhuma vaga devolvida');
  return { vagas: ok, falhas };
}

// Algumas empresas escrevem só "Hybrid" no local; a cidade está nos escritórios da vaga
const POR_ESCRITORIO = new Set(['cloudflare']);
// Empresas que só contratam no Brasil e escrevem apenas "Remoto" no local
const SO_BRASIL = new Set(['ifoodcarreiras', 'arcoeducacao', 'jusbrasil', 'rdsourcing']);
const locaisGh = (j: J, s: string) => { const l = resolver(j.location?.name); if (!l.length && SO_BRASIL.has(s) && /^\s*remot[oe]\s*$/i.test(j.location?.name ?? '')) return resolver('Brasil'); return l.length || !j.offices || !POR_ESCRITORIO.has(s) ? l : resolver(j.offices.map((o: J) => o.location || o.name).join('; ')); };
const greenhouse = (qs: Quadro[]) => emLote(qs, 5, async ({ slug: s, nome }) => (await json(`https://boards-api.greenhouse.io/v1/boards/${s}/jobs?content=true`)).jobs.map((j: J): Bruta => ({
  id: `gh:${s}:${j.id}`, titulo: j.title, empresa: nome || (j.company_name?.trim() ?? s), url: j.absolute_url, data: iso(j.first_published),
  localTexto: j.location?.name, locais: locaisGh(j, s), modo: modalidade(j.location?.name), descricao: limparHtml(j.content),
})));

const MODO: Record<string, Modo> = { remote: 'remoto', hybrid: 'hibrido', onsite: 'presencial', 'on-site': 'presencial' };
const lever = (qs: Quadro[]) => emLote(qs, 5, async ({ slug: s, nome }) => (await json(`https://api.lever.co/v0/postings/${s}?mode=json`)).map((j: J): Bruta => {
  const ls: string[] = j.categories?.allLocations?.length ? j.categories.allLocations : [j.categories?.location];
  const dica = ls.length === 1 && PAISES.has(j.country) ? j.country : undefined, lidos = resolver(ls.join('; '), dica);
  // Só "Remoto" no local: vale o país que a empresa informou em campo próprio
  const locais = lidos.length || !PAISES.has(j.country) || !ls.every(l => /^\s*remot[oe]\s*$/i.test(l ?? '')) ? lidos : resolver(PAISES.get(j.country)!.nome);
  return { id: `lv:${s}:${j.id}`, titulo: j.text, empresa: nome || s, url: j.hostedUrl, data: iso(j.createdAt), localTexto: ls.filter(Boolean).join('; '), locais,
    modo: MODO[j.workplaceType] ?? modalidade(ls.join(' ')), sal: j.salaryRange && salario(j.salaryRange.min, j.salaryRange.max, j.salaryRange.currency, j.salaryRange.interval),
    contrato: j.categories?.commitment, descricao: limparHtml([j.description, ...(j.lists ?? []).map((l: J) => `<h3>${l.text}</h3><ul>${l.content}</ul>`), j.additional].filter(Boolean).join('\n')) };
}));

const ashby = (qs: Quadro[]) => emLote(qs, 4, async ({ slug: s, nome }) => (await json(`https://api.ashbyhq.com/posting-api/job-board/${s}?includeCompensation=true`)).jobs.filter((j: J) => j.isListed !== false).map((j: J): Bruta => {
  const tx: [string, J][] = [[j.location, j.address], ...(j.secondaryLocations ?? []).map((l: J) => [l.location, l.address])];
  const locais = tx.flatMap(([t, a]) => {
    const p = a?.postalAddress ?? a, comp = [p?.addressLocality, p?.addressRegion, p?.addressCountry].filter(Boolean).join(', ');
    const x = p?.addressCountry ? resolver(comp) : [], y = resolver(t);
    // O endereço estruturado é mais confiável, salvo quando omite a cidade que o texto informa
    return x.length && (x[0].cidade || !y.some(l => l.cidade && l.pais === x[0].pais)) ? x : y;
  });
  const c = j.compensation?.summaryComponents?.find((c: J) => c.compensationType === 'Salary');
  return { id: `ab:${s}:${j.id}`, titulo: j.title, empresa: nome || s, url: j.jobUrl, data: iso(j.publishedAt), localTexto: tx.map(x => x[0]).filter(Boolean).join('; '), locais: unicos(locais),
    modo: MODO[j.workplaceType?.toLowerCase()] ?? (j.isRemote ? 'remoto' : modalidade(j.location)), sal: c && salario(c.minValue, c.maxValue, c.currencyCode, c.interval), contrato: j.employmentType, descricao: limparHtml(j.descriptionHtml ?? j.descriptionPlain) };
}));
const unicos = (l: Local[]) => [...new Map(l.map(x => [`${x.pais}|${x.estado}|${x.cidade}`, x])).values()];

const TIPO_TT: Record<string, string> = { FULL_TIME: 'Full-time', PART_TIME: 'Part-time', TEMPORARY: 'Temporary', CONTRACTOR: 'Contract', INTERN: 'Estágio' };
/** Teamtailor publica, em cada página de carreiras, um JSON Feed com todas as vagas abertas. */
export function lerTeamtailor(v: J, s: string, nome: string): Bruta {
  const p = v._jobposting ?? {}, es: J[] = [p.jobLocation ?? []].flat().map((l: J) => l?.address ?? {}).filter((a: J) => a.addressLocality || a.addressCountry), sal = p.baseSalary?.value ?? {};
  const locais = unicos(es.flatMap(a => { const c = String(a.addressCountry ?? '').toUpperCase(), dica = PAISES.has(c) ? c : undefined, l = resolver([a.addressLocality, dica && PAISES.get(dica)!.nome].filter(Boolean).join(', '), dica); return l.length || !dica ? l : resolver(PAISES.get(dica)!.nome); }));
  return { id: `tt:${s}:${v.id}`, titulo: v.title, empresa: nome, url: v.url, data: iso(v.date_published ?? p.datePosted), expira: p.validThrough ? Date.parse(p.validThrough) || null : null, localTexto: [...new Set(es.map(a => a.addressLocality).filter(Boolean))].join('; '), locais,
    modo: p.jobLocationType === 'TELECOMMUTE' ? 'remoto' : modalidade(v.title), sal: salario(sal.minValue ?? sal.value, sal.maxValue ?? sal.value, p.baseSalary?.currency, sal.unitText), contrato: TIPO_TT[[p.employmentType].flat()[0]], descricao: limparHtml(v.content_html ?? p.description) };
}
const teamtailor = (qs: Quadro[]) => emLote(qs, 2, async ({ slug: s, nome }) => {
  const fora: Bruta[] = [];
  for (let p = 1; p <= 20; p++) { const j = await json(`https://${s}.teamtailor.com/jobs.json?page=${p}&per_page=100`); for (const v of j.items) fora.push(lerTeamtailor(v, s, nome || j.title)); if (!j.next_url || !j.items.length) break; await espera(300); }
  return fora;
});

const lerHimalayas = (v: J): Bruta => ({ id: `hm:${v.guid}`, titulo: v.title, empresa: v.companyName, url: v.applicationLink, data: iso(v.pubDate), localTexto: v.locationRestrictions?.join('; ') || 'Mundial',
  locais: resolver(v.locationRestrictions?.join('; ')), modo: 'remoto', sal: salario(v.minSalary, v.maxSalary, v.currency, v.salaryPeriod), contrato: v.employmentType, expira: v.expiryDate ? Date.parse(new Date(typeof v.expiryDate === 'number' && v.expiryDate < 1e12 ? v.expiryDate * 1000 : v.expiryDate).toISOString()) : null, descricao: limparHtml(v.description ?? v.excerpt) });
/** Sem chave, a API recusa (429) depois de umas 160 páginas seguidas: uma por segundo, com pausa longa se ela pedir. */
async function paginaHimalayas(u: string): Promise<J> {
  for (let i = 0; ; i++) { await espera(1000); try { return await json(`https://himalayas.app/jobs/api${u}`, 1); } catch (e) { if (i >= 2 || (e as { status?: number }).status !== 429) throw e; await espera(60000); } }
}
async function himalayas(): Promise<Resultado> {
  const vagas: Bruta[] = [], falhas: string[] = []; let cursor = '';
  // A lista geral só alcança as mais novas do mundo; esta busca traz todas as abertas a quem mora no Brasil, em qualquer idioma
  for (let p = 1; p <= 500; p++) {
    let j; try { j = await paginaHimalayas(`/search?country=BR&sort=recent&page=${p}`); } catch (e) { falhas.push(`busca do Brasil parou na página ${p}: ${(e as Error).message}`); break; }
    if (!j.jobs?.length) break; vagas.push(...j.jobs.map(lerHimalayas));
  }
  for (let i = 0; i < 75; i++) {
    let j; try { j = await paginaHimalayas(`?limit=20${cursor && `&cursor=${encodeURIComponent(cursor)}`}`); } catch (e) { falhas.push(`parou na página ${i + 1}: ${(e as Error).message}`); break; }
    vagas.push(...j.jobs.map(lerHimalayas));
    cursor = j.nextCursor; if (!cursor) break;
  }
  if (!vagas.length) throw new Error(falhas[0] ?? 'nenhuma vaga devolvida');
  return { vagas, falhas };
}
async function arbeitnow(): Promise<Resultado> {
  const vagas: Bruta[] = [];
  for (let p = 1; p <= 8; p++) {
    let j; try { j = await json(`https://www.arbeitnow.com/api/job-board-api?page=${p}`); } catch (e) { if (!vagas.length) throw e; return { vagas, falhas: [`parou na página ${p}: ${(e as Error).message}`] }; }
    // O site é voltado à Alemanha: usada só para desempatar cidades homônimas
    for (const v of j.data) { let l = resolver(v.location, 'DE'); if (!l.some(x => x.cidade) && v.location) { const g = resolver(v.location); if (g.some(x => x.cidade || (x.pais && x.pais !== 'DE'))) l = g; else if (!/german|deutsch/i.test(v.location)) l = l.filter(x => x.estado); }
      vagas.push({ id: `an:${v.slug}`, titulo: v.title, empresa: v.company_name, url: v.url, data: iso(v.created_at), localTexto: v.location, locais: l, modo: v.remote ? 'remoto' : modalidade(v.location), contrato: v.job_types?.join(' '), descricao: limparHtml(v.description) }); }
    if (!j.links?.next || !j.data.length) break; await espera(700);
  }
  return { vagas };
}
async function jobicy(): Promise<Resultado> {
  const j = await json('https://jobicy.com/api/jobs?count=100');
  return { vagas: j.jobs.map((v: J): Bruta => ({ id: `jc:${v.id}`, titulo: v.jobTitle, empresa: v.companyName, url: v.url, data: iso(v.pubDate), localTexto: v.jobGeo, locais: resolver(v.jobGeo), modo: 'remoto', sal: salario(v.salaryMin, v.salaryMax, v.salaryCurrency, v.salaryPeriod), contrato: [v.jobType].flat().join(' '), descricao: limparHtml(v.jobDescription ?? v.jobExcerpt) })) };
}
async function remotive(): Promise<Resultado> {
  const j = await json('https://remotive.com/api/remote-jobs');
  return { vagas: j.jobs.map((v: J): Bruta => ({ id: `rm:${v.id}`, titulo: v.title, empresa: v.company_name, url: v.url, data: iso(v.publication_date), localTexto: v.candidate_required_location, locais: resolver(v.candidate_required_location), modo: 'remoto', contrato: v.job_type, descricao: limparHtml(v.description) })) };
}
async function remoteok(): Promise<Resultado> {
  const j = await json('https://remoteok.com/api');
  // A API informa salário sem declarar a moeda, então ele não é usado
  return { vagas: j.filter((v: J) => v.position).map((v: J): Bruta => ({ id: `ro:${v.id}`, titulo: v.position, empresa: v.company, url: v.url, data: iso(v.date), localTexto: v.location, locais: resolver(v.location), modo: 'remoto', descricao: limparHtml(v.description) })) };
}

// SmartRecruiters: empresas de hotelaria, indústria, laboratório, obras, agro e logística.
// A lista não traz o anúncio completo, que exige uma consulta por vaga; por isso
// ficam só os países de língua portuguesa e espanhola da América do Sul, México e Portugal.
const PAISES_SR = ['br', 'pt', 'ar', 'cl', 'co', 'mx', 'pe', 'uy'];
const smartrecruiters = (qs: Quadro[], emDia: (id: string, v: string) => boolean) => {
  let livre = 0; // no máximo 8 consultas por segundo, abaixo do limite de 10 da API
  const pedir = async (u: string) => { const t = livre = Math.max(Date.now(), livre + 125); await espera(t - Date.now()); return json(`https://api.smartrecruiters.com/v1/companies/${u}`, 3); };
  return emLote(qs, 4, async ({ slug: s, nome }) => {
    const lista: J[] = [];
    for (const p of PAISES_SR) for (let i = 0; ; i += 100) { const j = await pedir(`${s}/postings?limit=100&offset=${i}&country=${p}`); lista.push(...j.content); if (!j.content.length || i + 100 >= j.totalFound) break; }
    const fora: Bruta[] = [];
    const uma = async (j: J) => {
      const id = `sr:${s}:${j.id}`, l = j.location ?? {}, texto = l.fullLocation || [l.city, l.region].filter(Boolean).join(', '), pais = String(l.country ?? '').toUpperCase();
      const b: Bruta = { id, titulo: j.name, empresa: nome || j.company?.name || s, url: `https://jobs.smartrecruiters.com/${s}/${j.id}`, data: iso(j.releasedDate), localTexto: texto, locais: resolver(texto, PAISES.has(pais) ? pais : undefined),
        modo: l.remote ? 'remoto' : l.hybrid ? 'hibrido' : null, contrato: j.typeOfEmployment?.label, setor: [j.function?.id === 'other' ? '' : j.function?.label, j.department?.label].filter(Boolean).join(' | '), versao: `${j.releasedDate}|${j.name}` };
      if (emDia(id, b.versao!)) return fora.push(b);
      try {
        const d = await pedir(`${s}/postings/${j.id}`), c = d.compensation;
        b.descricao = limparHtml(Object.values((d.jobAd?.sections ?? {}) as J).filter((x: J) => x?.text).map((x: J) => `<h3>${x.title ?? ''}</h3>${x.text}`).join('\n'));
        if (c) b.sal = salario(c.min, c.max, c.currency, c.period);
      } catch { b.versao += '|sem anúncio'; } // tenta de novo na próxima coleta
      fora.push(b);
    };
    const fila = [...lista]; await Promise.all([0, 1, 2].map(async () => { while (fila.length) await uma(fila.shift()); }));
    return fora;
  });
};
export const FONTES: Fonte[] = [
  { id: 'greenhouse', nome: 'Greenhouse', site: 'https://www.greenhouse.com', termos: 'API pública do quadro de vagas de cada empresa.', completa: true, buscar: greenhouse },
  { id: 'lever', nome: 'Lever', site: 'https://www.lever.co', termos: 'API pública do quadro de vagas de cada empresa.', completa: true, buscar: lever },
  { id: 'ashby', nome: 'Ashby', site: 'https://www.ashbyhq.com', termos: 'API pública do quadro de vagas de cada empresa.', completa: true, buscar: ashby },
  { id: 'smartrecruiters', nome: 'SmartRecruiters', site: 'https://www.smartrecruiters.com', termos: 'API pública das vagas de cada empresa.', completa: true, buscar: smartrecruiters },
  { id: 'teamtailor', nome: 'Teamtailor', site: 'https://www.teamtailor.com', termos: 'Lista pública de vagas da página de carreiras de cada empresa.', completa: true, buscar: teamtailor },
  { id: 'espiritosanto', nome: 'Agências do Trabalhador (ES)', site: 'https://dados.es.gov.br/dataset/vagas-de-emprego', termos: 'Dados abertos do Governo do Espírito Santo (Setades), licença CC-BY: exige crédito.', buscar: () => espiritoSanto() },
  { id: 'arbeitnow', nome: 'Arbeitnow', site: 'https://www.arbeitnow.com', termos: 'API pública; pede crédito com link e contato para uso comercial.', buscar: arbeitnow },
  { id: 'jobicy', nome: 'Jobicy', site: 'https://jobicy.com', termos: 'API pública; pede crédito com link para o anúncio.', buscar: jobicy },
  { id: 'remotive', nome: 'Remotive', site: 'https://remotive.com', termos: 'No máximo 4 consultas por dia; exige crédito e proíbe repassar as vagas ou exigir cadastro para vê-las.', buscar: remotive },
  { id: 'himalayas', nome: 'Himalayas', site: 'https://himalayas.app', termos: 'API pública; permite mostrar as vagas em site próprio, com link; proíbe repassá-las a outros sites.', buscar: himalayas },
  { id: 'remoteok', nome: 'Remote OK', site: 'https://remoteok.com', termos: 'Exige crédito com link direto; não permite usar o logotipo.', buscar: remoteok },
];
