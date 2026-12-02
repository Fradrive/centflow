import { dateInMonth, daysInMonth, monthKey, shiftMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Entry, State } from "@/lib/types";

/** "month" é o mês aberto no título; "range" usa `from` e `to` */
export type Period = "month" | "3m" | "year" | "all" | "range";

export type EntryFilters = {
  period: Period;
  from?: string;
  to?: string;
  categoryId?: string;
  subcategoryId?: string;
  kind: "all" | "subscriptions" | "oneoff";
  sort: "date" | "amount";
};

export const NO_FILTERS: EntryFilters = { period: "month", kind: "all", sort: "date" };

/** Sem acentos nem maiúsculas, para "cafe" encontrar "Café" */
export const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();

/** Intervalo pedido, por omissão do mês aberto até hoje (ou ao fim do mês, se já passou) */
export function defaultRange(month: string, today: string) {
  const end = dateInMonth(month, daysInMonth(month));
  return { from: `${month}-01`, to: today < end ? today : end };
}

/** Quantos filtros estão ligados (para o botão e para saber se mostra "Sem resultados") */
export function activeCount(f: EntryFilters): number {
  return [f.period !== "month", Boolean(f.categoryId), Boolean(f.subcategoryId), f.kind !== "all", f.sort !== "date"].filter(Boolean).length;
}

type Context = { month: string; today: string; query: string };

/**
 * Os registos que passam na pesquisa e nos filtros, já ordenados (por data, os mais recentes
 * primeiro; por valor, os maiores). Com pesquisa e o período por omissão procura em todos os meses.
 */
export function filterEntries(state: State, f: EntryFilters, { month, today, query }: Context): Entry[] {
  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const subById = new Map(state.subcategories.map((s) => [s.id, s]));
  const q = fold(query.trim());
  // filtros de uma categoria que entretanto foi apagada deixam de contar
  const categoryId = f.categoryId && catById.has(f.categoryId) ? f.categoryId : undefined;
  const subcategoryId = categoryId && f.subcategoryId && subById.has(f.subcategoryId) ? f.subcategoryId : undefined;

  const inPeriod = (date: string) => {
    switch (f.period) {
      case "month":
        return q ? true : monthKey(date) === month;
      case "3m":
        return monthKey(date) >= shiftMonth(monthKey(today), -2) && monthKey(date) <= monthKey(today);
      case "year":
        return date.slice(0, 4) === today.slice(0, 4);
      case "all":
        return true;
      case "range":
        return (!f.from || date >= f.from) && (!f.to || date <= f.to);
    }
  };

  const matches = (e: Entry) => {
    const item = itemById.get(e.itemId);
    if (categoryId && item?.categoryId !== categoryId) return false;
    if (subcategoryId && item?.subcategoryId !== subcategoryId) return false;
    if (f.kind === "subscriptions" && !e.recurringId) return false;
    if (f.kind === "oneoff" && e.recurringId) return false;
    if (!q) return true;
    const cat = item && catById.get(item.categoryId);
    const sub = item?.subcategoryId ? subById.get(item.subcategoryId) : undefined;
    return [item?.name, cat?.name, sub?.name, formatMoney(e.amount)].some((text) => text && fold(text).includes(q));
  };

  // no mesmo dia (ou com o mesmo valor), o último registado primeiro
  return state.entries
    .map((e, order) => ({ e, order }))
    .filter(({ e }) => inPeriod(e.date) && matches(e))
    .sort((a, b) =>
      f.sort === "amount"
        ? b.e.amount - a.e.amount || b.e.date.localeCompare(a.e.date) || b.order - a.order
        : b.e.date.localeCompare(a.e.date) || b.order - a.order,
    )
    .map(({ e }) => e);
}
