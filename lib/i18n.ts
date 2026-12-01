import ar from "./locales/ar";
import bn from "./locales/bn";
import en, { enGB } from "./locales/en";
import es, { es419 } from "./locales/es";
import fr, { frCA } from "./locales/fr";
import hi from "./locales/hi";
import id from "./locales/id";
import pt, { ptBR } from "./locales/pt";
import ru from "./locales/ru";
import zhHans from "./locales/zh-Hans";
import zhHant from "./locales/zh-Hant";

/** Texto com formas de plural (as categorias do Intl.PluralRules) */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Entry = string | Plural;
export type Key = keyof typeof en;
export type Dict = Record<Key, Entry>;
/** Tradução que pode não ter as chaves mais recentes (essas ficam em inglês) */
export type Translations = Partial<Dict>;

type Language = {
  code: string;
  /** Etiqueta para o Intl (datas, números, moedas) */
  intl: string;
  /** Nome na própria língua, como na lista de idiomas do iPhone */
  native: string;
  dict: Translations;
  variant?: Translations;
  rtl?: boolean;
};

/** As 10 línguas mais faladas (Ethnologue 2025) e as suas variantes principais */
export const LANGUAGES: Language[] = [
  { code: "en-US", intl: "en-US", native: "English (US)", dict: en },
  { code: "en-GB", intl: "en-GB", native: "English (UK)", dict: en, variant: enGB },
  { code: "zh-Hans", intl: "zh-Hans-CN", native: "简体中文", dict: zhHans },
  { code: "zh-Hant", intl: "zh-Hant-TW", native: "繁體中文", dict: zhHant },
  { code: "hi", intl: "hi-IN", native: "हिन्दी", dict: hi },
  { code: "es-ES", intl: "es-ES", native: "Español (España)", dict: es },
  { code: "es-419", intl: "es-419", native: "Español (Latinoamérica)", dict: es, variant: es419 },
  { code: "ar", intl: "ar", native: "العربية", dict: ar, rtl: true },
  { code: "fr-FR", intl: "fr-FR", native: "Français (France)", dict: fr },
  { code: "fr-CA", intl: "fr-CA", native: "Français (Canada)", dict: fr, variant: frCA },
  { code: "bn", intl: "bn-BD", native: "বাংলা", dict: bn },
  { code: "pt-PT", intl: "pt-PT", native: "Português (Portugal)", dict: pt },
  { code: "pt-BR", intl: "pt-BR", native: "Português (Brasil)", dict: pt, variant: ptBR },
  { code: "ru", intl: "ru-RU", native: "Русский", dict: ru },
  { code: "id", intl: "id-ID", native: "Bahasa Indonesia", dict: id },
];

export const DEFAULT_LANGUAGE = "en-GB";
/** Língua dos dados guardados antes de a app ter idiomas */
export const LEGACY_LANGUAGE = "pt-PT";

const BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));
const tables = new Map<string, Dict>();

function languageOf(code?: string): Language {
  return BY_CODE.get(code ?? "") ?? BY_CODE.get(DEFAULT_LANGUAGE)!;
}

function tableOf(code: string): Dict {
  let table = tables.get(code);
  if (!table) {
    const lang = languageOf(code);
    table = { ...en, ...lang.dict, ...lang.variant };
    tables.set(code, table);
  }
  return table;
}

let current = languageOf(DEFAULT_LANGUAGE);
let table = tableOf(current.code);
let numbers = new Intl.NumberFormat(current.intl);
let plurals = new Intl.PluralRules(current.intl);

/** Chamado pelo store sempre que o idioma das definições muda */
export function setLanguage(code?: string) {
  const next = languageOf(code);
  if (next === current) return;
  current = next;
  table = tableOf(next.code);
  numbers = new Intl.NumberFormat(next.intl);
  plurals = new Intl.PluralRules(next.intl);
}

export const language = () => current.code;
export const locale = () => current.intl;
export const isRTL = () => Boolean(current.rtl);
export const isLanguage = (code: unknown): code is string =>
  typeof code === "string" && BY_CODE.has(code);

type Vars = Record<string, string | number>;

function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    if (value === undefined) return match;
    return typeof value === "number" ? numbers.format(value) : value;
  });
}

/** Número com os algarismos da língua (ex.: dias do calendário) */
export const num = (n: number) => numbers.format(n);

const textOf = (entry: Entry) => (typeof entry === "string" ? entry : entry.other);

/** Texto traduzido; {nome} é trocado pelo valor (os números saem no formato da língua) */
export function t(key: Key, vars?: Vars): string {
  return fill(textOf(table[key]), vars);
}

/** Texto com plural: escolhe a forma certa para `n` (também disponível como {n}) */
export function tn(key: Key, n: number, vars?: Vars): string {
  const entry = table[key];
  const text =
    typeof entry === "string" ? entry : (entry[plurals.select(n)] ?? entry.other);
  return fill(text, { n, ...vars });
}

/** Texto noutra língua (ex.: nomes das categorias iniciais ao mudar de idioma) */
export function tIn(code: string, key: Key): string {
  return textOf(tableOf(languageOf(code).code)[key]);
}

/** "A, B e C" na língua atual */
export function list(parts: string[]): string {
  return new Intl.ListFormat(current.intl, { type: "conjunction" }).format(parts);
}

/** Nome da língua na língua atual (linha de baixo na lista de idiomas) */
export function languageName(code: string): string {
  const lang = languageOf(code);
  try {
    return new Intl.DisplayNames([current.intl], { type: "language" }).of(lang.intl.replace(/-(CN|TW)$/, "")) ?? lang.native;
  } catch {
    return lang.native;
  }
}

/** Primeira letra maiúscula (títulos com nomes de meses, "Hoje", ...) */
export function capitalize(text: string): string {
  return text ? text[0].toLocaleUpperCase(current.intl) + text.slice(1) : text;
}
