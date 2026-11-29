export const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (y: number, m: number, d: number) =>
  `${y}-${pad(m)}-${pad(d)}`;

/** Aceita "2026-11-29" ou "2026-11" (dia 1) */
function parse(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y, m, d || 1];
}

export function todayISO(): string {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** "2026-11" a partir de "2026-11-29" */
export const monthKey = (date: string) => date.slice(0, 7);

export const dayOfMonth = (date: string) => Number(date.slice(8, 10));

export const yearOf = (key: string) => key.slice(0, 4);

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = parse(key);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(key: string): number {
  const [y, m] = parse(key);
  return new Date(y, m, 0).getDate();
}

/** Data no mês `key` com o dia `day`; um dia que não existe passa para o último do mês */
export function dateInMonth(key: string, day: number): string {
  const [y, m] = parse(key);
  return iso(y, m, Math.min(day, daysInMonth(key)));
}

/** Ocorrência mensal seguinte a `date`, no dia `day` */
export function nextOccurrence(date: string, day: number): string {
  return dateInMonth(shiftMonth(monthKey(date), 1), day);
}

/** Primeira ocorrência mensal (dia `day`, ajustado ao fim do mês) estritamente depois de `date` */
export function occurrenceAfter(date: string, day: number): string {
  const inMonth = dateInMonth(monthKey(date), day);
  return inMonth > date ? inMonth : nextOccurrence(date, day);
}

export const isLastDayOfMonth = (date: string) =>
  dayOfMonth(date) === daysInMonth(monthKey(date));

export function addDays(date: string, delta: number): string {
  const [y, m, d] = parse(date);
  const x = new Date(y, m - 1, d + delta);
  return iso(x.getFullYear(), x.getMonth() + 1, x.getDate());
}

export const monthName = (key: string) => MONTHS[parse(key)[1] - 1];

export function monthTitle(key: string): string {
  const name = monthName(key);
  return name[0].toUpperCase() + name.slice(1);
}

/** "29 nov" */
export function shortDate(date: string): string {
  const [, m, d] = parse(date);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

/** "Hoje", "Ontem" ou "sex, 27 nov" */
export function dayLabel(date: string, today: string): string {
  if (date === today) return "Hoje";
  if (date === addDays(today, -1)) return "Ontem";
  const [y, m, d] = parse(date);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${weekday}, ${d} ${MONTHS[m - 1].slice(0, 3)}`;
}
