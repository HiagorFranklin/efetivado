import assert from 'node:assert/strict';
import { test } from 'node:test';
import { montar, repetidas } from '../coleta/montar';
import { resolver } from '../coleta/geo';
import { lerCsv, lerEspiritoSanto } from '../coleta/espirito-santo';
import { FONTES as COLETA } from '../coleta/fontes';
import type { Bruta } from '../coleta/tipos';
import { FONTES } from '../src/lib/vagas/fontes';
import { desempacotar, empacotar, type Pacote } from '../src/lib/vagas/pacote';

const AGORA = Date.now(), DIA = 864e5;
const v = (id: string, titulo: string, empresa: string, lugar: string, x: Partial<Bruta> = {}): Bruta => ({ id, titulo, empresa, url: `https://exemplo.test/${id}`, data: AGORA - DIA, localTexto: lugar, locais: resolver(lugar), modo: null, descricao: '', ...x });
const brutas = [
  v('1', 'Enfermeiro', 'Hospital Teste', 'Curitiba, PR, Brasil', { sal: { min: 48000, max: 60000, moeda: 'BRL' } }),
  v('2', 'Desenvolvedor Python Sênior', 'Teste SA', 'Brasil', { modo: 'remoto', descricao: 'Python e SQL' }),
  v('3', 'Vendedor', 'Loja Teste', 'São Paulo, SP, Brasil', { data: AGORA - 40 * DIA }),
  v('4', 'Engineer', 'Example GmbH', 'Berlin, Germany'), v('5', 'Vencida', 'X', 'Brasil', { expira: AGORA - DIA }), { ...v('6', 'Sem link', 'X', 'Brasil'), url: 'javascript:alert(1)' },
];
const vagas = montar('greenhouse', brutas, AGORA), pacote = empacotar(vagas, { greenhouse: { n: vagas.length, em: AGORA, falhas: 0 } }, AGORA);

test('coleta: descarta vaga vencida e link inseguro', () => assert.deepEqual(vagas.map(x => x.titulo), ['Enfermeiro', 'Desenvolvedor Python Sênior', 'Vendedor', 'Engineer']));
test('pacote: ida e volta sem perder dados', () => {
  const r = desempacotar(JSON.parse(JSON.stringify(pacote)) as Pacote, AGORA), min = (t: number | null) => t && Math.floor(t / 6e4);
  assert.deepEqual(r.map(x => ({ ...x, data: min(x.data) })), vagas.map(x => ({ ...x, data: min(x.data) })));
  const comPrazo = empacotar([{ ...vagas[0], expira: AGORA + DIA }], pacote.fontes, AGORA); assert.equal(desempacotar(comPrazo, AGORA).length, 1); assert.equal(desempacotar(comPrazo, AGORA + 2 * DIA).length, 0);
});
test('repetidas: fica o anúncio da página da empresa', () => {
  const a = montar('himalayas', [v('h1', 'Enfermeiro', 'Hospital Teste', 'Brasil')], AGORA); assert.deepEqual([...repetidas([...a, ...vagas])], ['https://exemplo.test/h1']);
});
test('fontes: a lista do navegador é a mesma da coleta, sem as que não autorizam site público', () => {
  assert.deepEqual(COLETA.map(f => f.id).sort(), FONTES.map(f => f.id).sort()); assert.ok(!FONTES.some(f => ['adzuna', 'empregare', 'jooble'].includes(f.id)));
  for (const f of COLETA) assert.equal(!!f.completa, !!FONTES.find(x => x.id === f.id)!.completa, f.id);
});
test('Espírito Santo: a vaga diz como se candidatar e lista velha não entra', () => {
  const d = new Date(AGORA), hoje = `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`, csv = `VAGA,CÓDIGO DA VAGA,DESCRIÇÃO DA VAGA,QUANTIDADE,dataAtualizacao,posto\nVaga de teste,11,"a, b",2,${hoje},Cariacica\nVelha,12,x,1,1/2/2020,Cariacica\n`;
  const l = lerCsv(csv).map(x => lerEspiritoSanto(x, 'https://dados.es.gov.br/x', AGORA)).filter(x => !!x), [m] = montar('espiritosanto', l, AGORA);
  assert.equal(l.length, 1); assert.equal(m.id, 'es:cariacica:11'); assert.match(m.aviso!, /Agência do Trabalhador \(Sine\) de Cariacica.*código 11.*2 vagas/);
});
test('navegador: busca, filtros, mapa e lugares respondem sem servidor', async () => {
  const lugares = { paises: [{ code: 'BR', nome: 'Brasil', cont: 'SA', lat: -10, lon: -55 }, { code: 'DE', nome: 'Alemanha', cont: 'EU', lat: 51, lon: 9 }], estados: { 'BR.18': 'Paraná', 'BR.27': 'São Paulo' }, cidades: [['Londrina', 'BR.18', -23.3, -51.2]] };
  const real = globalThis.fetch; let pedidos = 0;
  globalThis.fetch = (async (u: string) => { pedidos++; return Response.json(String(u).endsWith('vagas.json') ? pacote : lugares); }) as typeof fetch;
  try {
    const { responder } = await import('../src/lib/dados'); type R = { total: number; vagas: { titulo: string }[] }; const q = async (s: string) => await responder(`vagas?${s}`) as R;
    assert.equal((await q('')).total, 4); assert.equal((await q('pais=BR')).total, 3); assert.equal((await q('q=enfermeira&pais=BR')).vagas[0].titulo, 'Enfermeiro'); assert.equal((await q('modo=remoto')).total, 1); assert.equal((await q('dias=7&pais=BR')).total, 2); assert.equal((await q('moeda=BRL&smin=4500')).total, 1); assert.equal((await q('q=astronauta')).total, 0);
    const p = await responder('painel?pais=BR') as { total: number }; assert.equal(p.total, 3); const m = await responder('mapa?') as { paises: Record<string, { n: number }> }; assert.equal(m.paises.DE.n, 1);
    const f = await responder(`interpretar?q=${encodeURIComponent('vendedor em São Paulo')}`) as Record<string, string>; assert.equal(f.cidade, 'São Paulo'); assert.equal((await q(new URLSearchParams(f).toString())).total, 1);
    assert.equal((await responder('lugares?q=lond') as { nome: string }[])[0].nome, 'Londrina'); assert.equal(pedidos, 2, 'baixa os arquivos uma vez só');
  } finally { globalThis.fetch = real; }
});
test('relevância: a palavra digitada vem antes do sinônimo em outra língua', async () => {
  const { pontos, termosDe } = await import('../src/lib/vagas/busca'); const p = (tituloN: string, dias: number) => pontos({ tituloN, data: AGORA - dias * DIA } as never, termosDe('motorista'), AGORA);
  assert.ok(p(' motorista de distribuicao ', 60) > p(' analista growth drivers ', 0));
});
test('anúncio aberto a dezenas de países: conta para o Brasil quando o cita, não para os outros', async () => {
  const { preparar } = await import('../src/lib/vagas/agregador'); const l = (pais: string, cont: string) => ({ pais, estado: null, cidade: null, lat: 0, lon: 0, cont });
  const outros = Array.from({ length: 30 }, (_, i) => l(`X${i}`, i % 2 ? 'EU' : 'SA')), faz = (locais: unknown[]) => preparar([{ titulo: 'a', empresa: 'b', comps: [], profissao: null, data: 1, locais } as never])[0];
  const { PAISES } = await import('../src/lib/vagas/geo'); if (!PAISES.has('BR')) PAISES.set('BR', { code: 'BR', nome: 'Brasil', cont: 'SA', lat: 0, lon: 0 });
  const com = faz([...outros, l('BR', 'SA')]), sem = faz(outros);
  assert.deepEqual(com.locais.map(x => x.pais ?? x.cont).sort(), ['BR', 'EU']); assert.equal(com.global, 31); assert.ok(sem.locais.every(x => x.pais === null));
});
