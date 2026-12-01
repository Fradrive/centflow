import { capitalize, locale } from "./i18n";

const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (y: number, m: number, d: number) =>
  `${y}-${pad(m)}-${pad(d)}`;

/** Aceita "2026-11-29" ou "2026-11" (dia 1) */
function parse(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y, m, d || 1];
}

const toDate = (date: string) => {
  const [y, m, d] = parse(date);
  return new Date(y, m - 1, d);
};

export function todayISO(): string {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** "2026-11" a partir de "2026-11-29" */
export const monthKey = (date: string) => date.slice(0, 7);

export const dayOfMonth = (date: string) => Number(date.slice(8, 10));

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

/* Textos na língua da app (o Intl trata dos nomes, da ordem e dos algarismos) */

const formats = new Map<string, Intl.DateTimeFormat>();

function format(date: string, options: Intl.DateTimeFormatOptions): string {
  const id = `${locale()}|${JSON.stringify(options)}`;
  let f = formats.get(id);
  if (!f) {
    f = new Intl.DateTimeFormat(locale(), options);
    formats.set(id, f);
  }
  return f.format(toDate(date));
}

/** Nome do mês como aparece numa frase ("November", "novembro") */
export const monthName = (key: string) => format(key, { month: "long" });

/** Nome do mês como título ("Novembro") */
export const monthTitle = (key: string) => capitalize(monthName(key));

/** Mês abreviado, sem ponto final ("Nov", "nov") */
export const monthShort = (key: string) =>
  format(key, { month: "short" }).replace(/\.$/, "");

/** Ano com os algarismos da língua */
export const yearLabel = (key: string) => format(key, { year: "numeric" });

/** "29 Nov" / "Nov 29"; onde o Intl dá só números (pt-PT: 29/11), fica "29 nov" */
export function shortDate(date: string): string {
  const text = format(date, { day: "numeric", month: "short" });
  if (/\p{L}/u.test(text)) return text;
  return `${format(date, { day: "numeric" })} ${monthShort(date)}`;
}

/** "Today", "Yesterday" ou "Fri, 27 Nov" (`lower` para usar a meio de uma frase) */
export function dayLabel(date: string, today: string, lower = false): string {
  const diff = date === today ? 0 : date === addDays(today, -1) ? -1 : null;
  if (diff !== null) {
    const word = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(diff, "day");
    return lower ? word : capitalize(word);
  }
  const weekday = format(date, { weekday: "short" });
  // pt-PT abrevia com a palavra inteira ("segunda"): fica "seg", como sempre foi na app
  const short = locale() === "pt-PT" ? weekday.slice(0, 3) : weekday.replace(/\.$/, "");
  return `${short}, ${shortDate(date)}`;
}

/** Iniciais dos dias da semana a começar no primeiro dia da semana da língua */
export function weekdayInitials(): string[] {
  const first = firstDayOfWeek();
  // 2026-11-02 é uma segunda-feira
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays("2026-11-02", (first - 1 + i) % 7), { weekday: "narrow" }),
  );
}

/** 1 = segunda ... 7 = domingo (Intl.Locale.getWeekInfo onde existe; senão segunda) */
export function firstDayOfWeek(): number {
  // em Portugal o calendário da app sempre começou à segunda (o CLDR diz domingo)
  if (locale() === "pt-PT") return 1;
  try {
    const info = new Intl.Locale(locale()) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    return info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 1;
  } catch {
    return 1;
  }
}

/** Dia da semana de uma data (1 = segunda ... 7 = domingo) */
export function weekday(date: string): number {
  return ((toDate(date).getDay() + 6) % 7) + 1;
}
