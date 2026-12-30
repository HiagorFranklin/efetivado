import { createHash } from 'node:crypto';
import { norm } from './geo';
import type { Alerta, Contrato, Nivel } from './tipos';

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', hellip: '…' };
const entidades = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (t, e: string) => {
  if (e[0] !== '#') return ENT[e.toLowerCase()] ?? t;
  const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
});
/** HTML da fonte vira texto puro: nada do anúncio é inserido como marcação na página. */
export function limparHtml(html: string | null | undefined, limite = 12000): string {
  if (!html) return '';
  let s = /&lt;\/?[a-z]/i.test(html) ? entidades(html) : html;
  s = s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '').replace(/<li\b[^>]*>/gi, '\n• ').replace(/<br\s*\/?>|<\/(p|div|ul|ol|h\d|tr|section)>/gi, '\n').replace(/<h\d\b[^>]*>/gi, '\n\n').replace(/<[^>]+>/g, '');
  s = entidades(s).replace(/\0/g, '').toWellFormed().replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/•\s*\n+/g, '• ').replace(/\n{3,}/g, '\n\n').trim();
  return s.length > limite ? `${s.slice(0, limite)}…` : s;
}

// nome canônico: variações (já sem acento e em minúsculas)
const TECNICAS: Record<string, string> = {
  JavaScript: 'javascript,js,ecmascript', TypeScript: 'typescript', Python: 'python', Java: 'java', 'C#': 'c#,csharp', 'C++': 'c++', '.NET': '.net,dotnet,asp.net', PHP: 'php', Ruby: 'ruby,ruby on rails,rails', Go: 'golang', Rust: 'rust', Kotlin: 'kotlin', Swift: 'swift', Scala: 'scala', SQL: 'sql',
  React: 'react,react.js,reactjs', 'React Native': 'react native', 'Next.js': 'next.js,nextjs', Angular: 'angular,angularjs', 'Vue.js': 'vue,vue.js,vuejs', 'Node.js': 'node.js,nodejs,node js', HTML: 'html,html5', CSS: 'css,css3,sass', Flutter: 'flutter', Android: 'android', iOS: 'ios', Django: 'django', Laravel: 'laravel', Spring: 'spring boot,spring framework', GraphQL: 'graphql', 'APIs REST': 'rest api,rest apis,restful,api rest,apis rest,restful apis', Microsserviços: 'microservices,microsservicos,microservice',
  PostgreSQL: 'postgresql,postgres', MySQL: 'mysql', MongoDB: 'mongodb,mongo', Redis: 'redis', Oracle: 'oracle', 'SQL Server': 'sql server,mssql', Elasticsearch: 'elasticsearch', Kafka: 'kafka', Spark: 'spark,pyspark', Airflow: 'airflow', dbt: 'dbt', Snowflake: 'snowflake', BigQuery: 'bigquery', Databricks: 'databricks', ETL: 'etl,elt',
  AWS: 'aws,amazon web services', Azure: 'azure', 'Google Cloud': 'gcp,google cloud', Docker: 'docker', Kubernetes: 'kubernetes,k8s', Terraform: 'terraform', Linux: 'linux', Git: 'git,github,gitlab', 'CI/CD': 'ci/cd,cicd,continuous integration', DevOps: 'devops', Observabilidade: 'observability,observabilidade,prometheus,grafana', 'Segurança da informação': 'cybersecurity,information security,seguranca da informacao,ciberseguranca', Redes: 'tcp/ip,networking protocols,redes de computadores',
  'Machine learning': 'machine learning,aprendizado de maquina', 'Deep learning': 'deep learning,neural networks', 'IA generativa': 'llm,llms,generative ai,genai,ia generativa', PyTorch: 'pytorch', TensorFlow: 'tensorflow', 'Análise de dados': 'data analysis,analise de dados,data analytics', Estatística: 'statistics,estatistica', 'Power BI': 'power bi,powerbi', Tableau: 'tableau', Looker: 'looker', Excel: 'microsoft excel,ms excel', R: 'rstudio', 'Testes automatizados': 'test automation,automated testing,testes automatizados,selenium,cypress,playwright',
  Figma: 'figma', 'UX design': 'ux,user experience,ux design', 'UI design': 'ui design,user interface', 'Pesquisa com usuários': 'user research,ux research,pesquisa com usuarios', Photoshop: 'photoshop', Illustrator: 'illustrator', 'Design system': 'design system,design systems', 'Edição de vídeo': 'video editing,edicao de video,premiere,after effects',
  SEO: 'seo', 'Google Ads': 'google ads,adwords', 'Google Analytics': 'google analytics,ga4', 'Marketing digital': 'digital marketing,marketing digital,performance marketing', 'Marketing de conteúdo': 'content marketing,marketing de conteudo', Copywriting: 'copywriting,redacao publicitaria', 'Redes sociais': 'social media,redes sociais', CRM: 'crm', Salesforce: 'salesforce', HubSpot: 'hubspot',
  Vendas: 'sales experience,quota,vendas,b2b sales,vendas b2b', Prospecção: 'prospecting,cold calling,prospeccao,outbound', 'Sucesso do cliente': 'customer success,sucesso do cliente', 'Atendimento ao cliente': 'customer support,customer service,atendimento ao cliente,atendimento ao publico', Zendesk: 'zendesk',
  Contabilidade: 'accounting,contabilidade,buchhaltung', 'Análise financeira': 'financial analysis,analise financeira,financial modeling,modelagem financeira', Auditoria: 'audit,auditoria,auditing', Tributário: 'tax,tributario,fiscal', IFRS: 'ifrs', SAP: 'sap', ERP: 'erp,totvs,netsuite', Compliance: 'compliance', 'Folha de pagamento': 'payroll,folha de pagamento', Recrutamento: 'talent acquisition,technical recruiting,full cycle recruiting,full-cycle recruiting,recrutamento e selecao', 'Direito contratual': 'contract law,direito contratual,contract negotiation',
  'Gestão de projetos': 'project management,gestao de projetos,projektmanagement', 'Gestão de produto': 'product management,gestao de produto,gestao de produtos', Scrum: 'scrum', Agile: 'agile,metodologias ageis,metodos ageis', Jira: 'jira', Kanban: 'kanban', PMP: 'pmp', Logística: 'logistics,logistica,logistik', 'Cadeia de suprimentos': 'supply chain,cadeia de suprimentos', Compras: 'procurement,sourcing,compras',
  AutoCAD: 'autocad', SolidWorks: 'solidworks', CAD: 'cad', PLC: 'plc,clp', 'Engenharia elétrica': 'electrical engineering,engenharia eletrica', 'Engenharia mecânica': 'mechanical engineering,engenharia mecanica', Manutenção: 'preventive maintenance,manutencao preventiva', Enfermagem: 'nursing,enfermagem', Farmacologia: 'pharmacology,farmacologia', 'Pesquisa clínica': 'clinical trials,clinical research,pesquisa clinica',
  Inglês: 'english,ingles,englisch', Espanhol: 'spanish,espanhol,espanol', Português: 'portuguese,portugues', Alemão: 'german,alemao,deutsch,deutschkenntnisse', Francês: 'french,frances,francais', Mandarim: 'mandarin,chinese', Japonês: 'japanese,japones',
};
const COMPORTAMENTAIS: Record<string, string> = {
  Comunicação: 'communication skills,communication,comunicacao', Liderança: 'leadership,lideranca', 'Trabalho em equipe': 'teamwork,team player,trabalho em equipe,teamfahigkeit', 'Resolução de problemas': 'problem solving,problem-solving,resolucao de problemas', Organização: 'organizational skills,organizacao,attention to detail', Autonomia: 'self starter,self-starter,autonomia,proatividade', Adaptabilidade: 'adaptability,adaptabilidade', Negociação: 'negotiation,negociacao', 'Pensamento crítico': 'critical thinking,pensamento critico', Colaboração: 'collaboration,cross-functional,colaboracao', 'Gestão do tempo': 'time management,gestao do tempo', Empatia: 'empathy,empatia', Criatividade: 'creativity,criatividade',
};
const mapa = (o: Record<string, string>) => new Map(Object.entries(o).flatMap(([nome, vs]) => [nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), ...vs.split(',')].map(v => [v, nome] as const)).filter(([v]) => v !== 'go' && v !== 'r'));
const MT = mapa(TECNICAS), MC = mapa(COMPORTAMENTAIS);
export const COMPETENCIAS = Object.keys(TECNICAS), COMPORTAMENTAIS_LISTA = Object.keys(COMPORTAMENTAIS);

function contarTermos(texto: string, m: Map<string, string>): Map<string, number> {
  const ps = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[\s,;:()[\]"“”'’|•!?]+/).map(p => p.replace(/^[-–/*]+|[.\-–/*]+$/g, '')).flatMap(p => m.has(p) || !p.includes('/') ? [p] : p.split('/'));
  const r = new Map<string, number>();
  const add = (k: string) => { const c = m.get(k); if (c) r.set(c, (r.get(c) ?? 0) + 1); };
  for (let i = 0; i < ps.length; i++) { add(ps[i]); if (i + 1 < ps.length) { const b = `${ps[i]} ${ps[i + 1]}`; add(b); if (i + 2 < ps.length) add(`${b} ${ps[i + 2]}`); } }
  return r;
}
// Termos comuns em textos institucionais: em anúncio, só contam no título ou quando se repetem
const GENERICAS = new Set(['Compliance', 'Compras', 'Vendas', 'Observabilidade', 'Logística', 'Cadeia de suprimentos', 'Gestão de produto', 'Tributário', 'Auditoria', 'Sucesso do cliente', 'Prospecção', 'Redes sociais', 'Agile', 'Contabilidade', 'Folha de pagamento', 'IA generativa']);
/** "Excel" também é verbo em inglês: vale só com inicial maiúscula no meio da frase. */
const temExcel = (t: string) => /[a-zà-ú0-9,;(/] ?Excel\b(?! (at|in) )/.test(t);
export function extrairCompetencias(texto: string, titulo?: string) {
  const vezes = contarTermos(texto, MT), noTitulo = titulo ? contarTermos(titulo, MT) : null;
  vezes.delete('Excel'); if (temExcel(texto) || /\b(microsoft|ms) excel\b/i.test(texto)) vezes.set('Excel', 1);
  return [...vezes].filter(([c, n]) => !noTitulo || n > 1 || !GENERICAS.has(c) || noTitulo.has(c)).sort((a, b) => Number(noTitulo?.has(b[0]) ?? 0) - Number(noTitulo?.has(a[0]) ?? 0) || b[1] - a[1]).map(x => x[0]);
}
export const extrairComportamentais = (texto: string) => [...contarTermos(texto, MC).keys()];
/** Escreve a competência digitada pelo usuário na forma do vocabulário, quando ela existe nele. */
export const canonica = (s: string) => MT.get(s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) ?? (/^go$/i.test(s.trim()) ? 'Go' : /^r$/i.test(s.trim()) ? 'R' : s.trim());

/** O nível vem só do título; quando ele não diz, fica como não informado. */
export function nivelDe(titulo: string): Nivel | null {
  const t = ` ${norm(titulo)} `;
  if (/ (intern|interns|internship|estagio|estagiari[oa]|trainee|praktikum|praktikant(in)?|werkstudent(in)?|working student|apprentice(ship)?|jovem aprendiz|aprendiz|ausbildung|auszubildende[r]?|azubi) /.test(t)) return 'estagio';
  if (/ (head of|head|director|diretora?|vp|vice president|chief|cto|cfo|ceo|coo|cmo|gerente(?! de (relacionamento|negocios|contas?|produtos?|projetos?|parcerias))|coordenadora?|supervisora?|lider|team lead|tech lead|teamleiter(in)?|leiter(in)?) /.test(t)) return 'lideranca';
  if (/ manager /.test(t) && !/ (product|account|project|program|programme|community|partner|partnerships?|success|marketing|social media|content|office|case|relationship|campaign|delivery|release|category|brand|event|events|territory|channel|implementation|risk|compliance|operations|projekt|key account|business development|development|procurement|solutions?|accounts|growth|vendor|portfolio|asset|sales|property|payroll|technical|sourcing|market|insights|commercial|programmatic|regional sales|store|shift|restaurant|filial|developer relations|people|talent|learning|knowledge|design|engagement|portfolio) manager /.test(t)) return 'lideranca';
  if (/ (senior|sr|staff|principal|especialista|iii|iv|expert) /.test(t)) return 'senior';
  if (/ (junior|jr|entry level|graduate|new grad|berufseinsteiger|early career) /.test(t)) return 'junior';
  if (/ (pleno|mid level|mid|intermediate|ii) /.test(t)) return 'pleno';
  return null;
}
export function contratoDe(bruto: string | null | undefined, titulo: string): Contrato | null {
  const t = ` ${norm(`${bruto ?? ''}`.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' '))} `, n = ` ${norm(titulo)} `;
  if (/ (intern|internship|estagio|praktikum|werkstudent|working student) /.test(t + n)) return 'estagio';
  if (/ (part time|parttime|teilzeit|meio periodo) /.test(t + n) && !/ (full time|vollzeit) /.test(t + n)) return 'parcial';
  if (/ (contract|contractor|temporary|temporario|freelance|freelancer|fixed term|befristet|seasonal|pj) /.test(t) || / (temporary|temporario|freelance|fixed term|contractor) /.test(n)) return 'temporario';
  if (/ (full time|fulltime|permanent|vollzeit|regular|clt|efetivo|unbefristet|festanstellung) /.test(t)) return 'integral';
  return null;
}

// Só frases dirigidas ao candidato. Palavras soltas como "gift card" ou "processing fee"
// aparecem no negócio normal de bancos e lojas e não podem gerar suspeita.
const SINAIS: [string, RegExp][] = [
  ['Pede pagamento ao candidato', /\b(taxa de (inscri[çc][ãa]o|cadastro|matr[íi]cula)|(pague|pagar|arcar com|custear) (pelo|do|de um|o|seu) (curso|treinamento|material|kit|uniforme|exame)|(pay|send|cover|deposit)\b[^.\n]{0,25}\b(registration|training|application|onboarding|visa processing) fees?\b|refundable (deposit|fee)|purchase your own starter kit)/i],
  ['Contato só por aplicativo de mensagens', /\b(only|exclusively|somente|apenas|exclusivamente|s[óo])\b[^.\n]{0,30}\b(whatsapp|telegram)\b|\b(whatsapp|telegram)\b[^.\n]{0,12}\b(only|exclusivamente|somente|apenas)\b|\b(contact|message|text|chame)\b[^.\n]{0,30}\btelegram\b/i],
  ['Promete ganho fácil', /\b(ganhe? (dinheiro )?(f[áa]cil|r[áa]pido)|dinheiro f[áa]cil|renda extra garantida|easy money|get rich quick|earn up to \$?\d[\d.,]* ?(per|a) day working)/i],
  ['Pagamento por vale-presente ou criptomoeda', /\b(paid|pay|payment|salary|wages|pagamento|sal[áa]rio|pago)\b[^.\n]{0,15}\b(in|via|by|with|em|por) (gift cards?|vales?[- ]presente|usdt|bitcoin|btc)\b|\b(buy|purchase|compre) gift cards\b/i],
  ['Pede dados sensíveis antes da contratação', /\b(envie|mande|informe|send|provide|share)\b[^.\n]{0,30}\b(seus? dados banc[áa]rios|foto do (rg|cpf|cart[ãa]o)|your (bank (account|details)|social security number|passport copy|credit card)|sua senha|your password)\b/i],
];
// Empresas costumam alertar sobre golpes no próprio anúncio; esse aviso não é um sinal
const AVISO = /\b(never|nunca|not|n[ãa]o|jamais|beware|cuidado|fraud\w*|scam\w*|golpe\w*|phishing|niemals|without|sem)\b/i;
export function sinaisDeGolpe(texto: string): Alerta[] {
  const r: Alerta[] = [];
  for (const [tipo, re] of SINAIS) for (const m of texto.matchAll(new RegExp(re.source, 'gi'))) {
    const ini = m.index, janela = texto.slice(Math.max(0, ini - 220), ini + m[0].length + 120);
    if (AVISO.test(janela)) continue;
    r.push({ tipo, trecho: texto.slice(Math.max(0, ini - 40), ini + m[0].length + 40).replace(/\s+/g, ' ').trim() }); break;
  }
  return r;
}
/** Muda quando o anúncio ou as regras de leitura mudam, para reprocessar só o necessário. */
const REGRAS = '3';
export const versaoDe = (...p: unknown[]) => createHash('sha1').update(REGRAS + JSON.stringify(p)).digest('base64url');
