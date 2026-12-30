export const n = (v: number) => v.toLocaleString('pt-BR');
export const pct = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 })}%`;
export const dinheiro = (v: number, moeda: string) => v.toLocaleString('pt-BR', { style: 'currency', currency: moeda, maximumFractionDigits: 0 });
export const salarioMes = (s: { min: number; max: number; moeda: string }) => { const a = Math.round(s.min / 12), b = Math.round(s.max / 12); return a === b ? `${dinheiro(a, s.moeda)} por mês` : `${dinheiro(a, s.moeda)} a ${dinheiro(b, s.moeda)} por mês`; };
export function quando(t: number | string | Date | null): string {
  if (!t) return 'Data não informada'; const d = new Date(t), dias = Math.floor((Date.now() - d.getTime()) / 864e5);
  return dias <= 0 ? 'Hoje' : dias === 1 ? 'Ontem' : dias < 30 ? `Há ${dias} dias` : dias < 60 ? 'Há 1 mês' : dias < 365 ? `Há ${Math.floor(dias / 30)} meses` : `Há mais de ${Math.floor(dias / 365)} ano${dias >= 730 ? 's' : ''}`;
}
export const dataHora = (t: number | string | Date) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
export const dia = (t: number | string | Date) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: typeof t === 'string' && t.length === 10 ? 'UTC' : 'America/Sao_Paulo' });
/** As telas pedem os dados como se houvesse servidor; quem responde é o próprio navegador. */
export async function api<T>(url: string, op?: { sinal?: AbortSignal }): Promise<T> {
  const { responder } = await import('./dados'), r = await responder(url);
  if (op?.sinal?.aborted) throw new DOMException('cancelado', 'AbortError');
  return r as T;
}
