import { daysInMonth, monthKey } from "./dates";
import type { Entry } from "./types";

export const sum = (list: Entry[]) => list.reduce((s, e) => s + e.amount, 0);

/** Soma os valores por chave (registos sem chave ficam de fora) */
export function sumBy(
  list: Entry[],
  keyOf: (e: Entry) => string | undefined,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of list) {
    const k = keyOf(e);
    if (k !== undefined) out.set(k, (out.get(k) ?? 0) + e.amount);
  }
  return out;
}

/** Gasto acumulado dia a dia num mês; índice 0 = dia 1 */
export function cumulative(entries: Entry[], month: string): number[] {
  const perDay = new Array<number>(daysInMonth(month)).fill(0);
  for (const e of entries) {
    if (monthKey(e.date) === month) perDay[Number(e.date.slice(8, 10)) - 1] += e.amount;
  }
  let acc = 0;
  return perDay.map((v) => (acc += v));
}

/** Topo "redondo" do eixo, em cêntimos (1, 2, 4, 6, 8 ou 10 × uma potência de 10) */
export function niceMax(cents: number): number {
  const euros = Math.max(cents / 100, 1);
  const exp = 10 ** Math.floor(Math.log10(euros));
  const step = [1, 2, 4, 6, 8, 10].find((m) => m * exp >= euros) ?? 10;
  return step * exp * 100;
}
