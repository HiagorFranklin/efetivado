import type { Bruta } from './tipos';
import { SEM_EMPRESA } from './tipos';
import { classificar } from './profissoes';
import { norm } from './geo';
import { contratoDe, extrairCompetencias, nivelDe, sinaisDeGolpe } from './texto';
import type { VagaPacote } from '../src/lib/vagas/pacote';
import { FONTES } from '../src/lib/vagas/fontes';

const ORDEM = new Map(FONTES.map((f, i) => [f.id, i]));
/** Classifica as vagas de uma fonte e descarta as inválidas ou vencidas. */
export function montar(fonte: string, brutas: Bruta[], agora: number): VagaPacote[] {
  const r = new Map<string, VagaPacote>();
  for (const v of brutas) {
    const titulo = v.titulo?.trim().slice(0, 200); if (!titulo || !v.empresa?.trim() || !/^https?:\/\//.test(v.url ?? '') || (v.expira && v.expira < agora)) continue;
    const d = v.descricao ?? '', { profissao, area } = classificar(titulo, [], v.setor), es = fonte === 'espiritosanto', id = es ? v.id : v.url;
    r.set(id, { id, fonte, titulo, empresa: v.empresa.trim().slice(0, 120), url: v.url, data: v.data, expira: v.expira ?? null, modo: v.modo, nivel: nivelDe(titulo), contrato: contratoDe(v.contrato, titulo), profissao, area, locais: v.locais, sal: v.sal ?? null,
      comps: extrairCompetencias(`${titulo}\n${d}`, titulo).slice(0, 6), alertas: sinaisDeGolpe(`${titulo}\n${d}`), aviso: es ? d.split('\n\n').slice(0, 2).join(' ') : undefined });
  }
  return [...r.values()];
}
/** Anúncio repetido em outra fonte: fica o da página da própria empresa. */
export function repetidas(vagas: VagaPacote[]): Set<string> {
  const dono = new Map<string, string>(), r = new Set<string>();
  for (const v of [...vagas].sort((a, b) => ORDEM.get(a.fonte)! - ORDEM.get(b.fonte)!)) {
    if (v.empresa === SEM_EMPRESA) continue;
    const k = `${norm(v.empresa)}|${norm(v.titulo)}`, f = dono.get(k); if (f && f !== v.fonte) r.add(v.id); else if (!f) dono.set(k, v.fonte);
  }
  return r;
}
