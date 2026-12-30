// Formato compacto do arquivo de vagas: textos repetidos viram índices, para o celular baixar menos.
import type { Contrato, Local, Modo, Nivel, Salario, Vaga } from './tipos';
export type EstadoFonte = { n: number; em: number | null; falhas: number };
type Linha = [fonte: number, id: string | 0, titulo: string, empresa: number, url: string, data: number | null, vence: number | null, modo: number, nivel: number, contrato: number, prof: number, area: number, locais: number[], sal: [number, number, string] | 0, comps: number[], alertas: number[], aviso: string | 0];
export type Pacote = { versao: 1; em: number; fontes: Record<string, EstadoFonte>; idsFontes: string[]; textos: string[]; locais: (string | number | null)[][]; vagas: Linha[] };
const MODO: Modo[] = ['presencial', 'hibrido', 'remoto'], NIVEL: Nivel[] = ['estagio', 'junior', 'pleno', 'senior', 'lideranca'], CONTRATO: Contrato[] = ['integral', 'parcial', 'temporario', 'estagio'];
const MIN = 6e4;
/** `expira` só existe nas fontes que declaram um prazo. */
export type VagaPacote = Omit<Vaga, 'busca' | 'tituloN' | 'global' | 'vistoEm' | 'localTexto'> & { expira: number | null; aviso?: string };

export function empacotar(vagas: VagaPacote[], fontes: Record<string, EstadoFonte>, em: number): Pacote {
  const textos: string[] = [], tm = new Map<string, number>(), locais: Pacote['locais'] = [], lm = new Map<string, number>(), idsFontes = Object.keys(fontes);
  const tx = (s: string | null) => { if (!s) return -1; let i = tm.get(s); if (i === undefined) { i = textos.length; textos.push(s); tm.set(s, i); } return i; };
  const lc = (l: Local) => { const a = [l.pais, l.estado, l.cidade, l.lat, l.lon, l.cont], k = JSON.stringify(a); let i = lm.get(k); if (i === undefined) { i = locais.length; locais.push(a); lm.set(k, i); } return i; };
  return { versao: 1, em, fontes, idsFontes, textos, locais, vagas: vagas.map((v): Linha => [idsFontes.indexOf(v.fonte), v.id === v.url ? 0 : v.id, v.titulo, tx(v.empresa), v.url, v.data && Math.floor(v.data / MIN), v.expira && Math.floor(v.expira / MIN),
    v.modo ? MODO.indexOf(v.modo) : -1, v.nivel ? NIVEL.indexOf(v.nivel) : -1, v.contrato ? CONTRATO.indexOf(v.contrato) : -1, tx(v.profissao), tx(v.area), v.locais.map(lc), v.sal ? [v.sal.min, v.sal.max, v.sal.moeda] : 0, v.comps.map(tx), v.alertas.map(a => tx(a.tipo)), v.aviso ?? 0]) };
}
export function desempacotar(p: Pacote, agora = Date.now()): VagaPacote[] {
  const locais = p.locais.map(([pais, estado, cidade, lat, lon, cont]) => ({ pais, estado, cidade, lat, lon, cont }) as Local), t = (i: number) => p.textos[i] ?? null, r: VagaPacote[] = [];
  for (const [f, id, titulo, empresa, url, data, vence, modo, nivel, contrato, prof, area, ls, sal, comps, alertas, aviso] of p.vagas) {
    if (vence && vence * MIN < agora) continue; // venceu depois da última coleta
    r.push({ id: id || url, fonte: p.idsFontes[f], titulo, empresa: t(empresa)!, url, data: data && data * MIN, expira: vence && vence * MIN, modo: MODO[modo] ?? null, nivel: NIVEL[nivel] ?? null, contrato: CONTRATO[contrato] ?? null, profissao: t(prof), area: t(area),
      locais: ls.map(i => locais[i]), sal: sal ? { min: sal[0], max: sal[1], moeda: sal[2] } as Salario : null, comps: comps.map(i => t(i)!), alertas: alertas.map(i => ({ tipo: t(i)!, trecho: '' })), aviso: aviso || undefined });
  }
  return r;
}
