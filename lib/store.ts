import { useSyncExternalStore } from "react";
import { dayOfMonth, isLastDayOfMonth, monthKey, nextOccurrence, todayISO } from "./dates";
import { DEFAULT_LANGUAGE, LEGACY_LANGUAGE, isLanguage, language, setLanguage } from "./i18n";
import { setSounds } from "./feedback";
import { setCurrency } from "./money";
import { freeColor, legacyColor } from "./palette";
import { CARRO, GASOLEO_ID, SEED, SEED_ICONS, localizeSeeds, markSeeds } from "./seed";
import type { Category, Entry, Recurring, Settings, State } from "./types";

const KEY = "centflow:v1";
/** Chave de quando a app ainda se chamava cashflow */
const LEGACY_KEY = "cashflow:v1";
const listeners = new Set<() => void>();
let state: State | null = null;

type Stored = Pick<State, "categories" | "items" | "entries"> &
  Partial<Pick<State, "subcategories" | "recurring" | "settings">>;

/** randomUUID só existe em contextos seguros (https ou localhost) */
function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  );
}

/**
 * Completa dados guardados por versões anteriores da app. Os dados de antes dos idiomas
 * estão em português: os nomes iniciais passam para a língua `fallback`.
 */
function migrate(s: Stored, fallback = DEFAULT_LANGUAGE): State {
  const hasGasoleo =
    !s.subcategories && s.items.some((i) => i.id === GASOLEO_ID);
  const noHues = s.categories.every((c) => c.hue === undefined && !c.color);
  const saved = s.settings?.language;
  const lang = isLanguage(saved) ? saved : fallback;
  const migrated: State = {
    categories: s.categories.map((c, i) => ({
      ...c,
      color: c.color ?? legacyColor(noHues ? i : c.hue),
      icon: c.icon ?? SEED_ICONS[c.id] ?? "tag",
    })),
    subcategories: s.subcategories ?? (hasGasoleo ? [CARRO] : []),
    items: hasGasoleo
      ? s.items.map((i) =>
          i.id === GASOLEO_ID ? { ...i, subcategoryId: CARRO.id } : i,
        )
      : s.items,
    entries: s.entries,
    recurring: s.recurring ?? [],
    settings: { ...SEED.settings, ...s.settings, language: lang },
  };
  if (isLanguage(saved)) return migrated;
  return localizeSeeds(markSeeds(migrated, LEGACY_LANGUAGE), LEGACY_LANGUAGE, lang);
}

/** Cria os registos das subscrições que já venceram (inclui dias em que a app esteve fechada) */
function generate(s: State, today: string): State {
  const created: Entry[] = [];
  const recurring = s.recurring.map((r) => {
    let next = r.next;
    for (let guard = 0; next <= today && guard < 240; guard++) {
      created.push({
        id: newId(),
        itemId: r.itemId,
        amount: r.amount,
        date: next,
        recurringId: r.id,
      });
      next = nextOccurrence(next, r.day);
    }
    return next === r.next ? r : { ...r, next };
  });
  return created.length
    ? { ...s, entries: [...s.entries, ...created], recurring }
    : s;
}

function persist(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // sem armazenamento disponível: a app continua a funcionar em memória
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return SEED;
    const loaded = generate(migrate(JSON.parse(raw) as Stored), todayISO());
    persist(loaded);
    return loaded;
  } catch {
    return SEED;
  }
}

function getSnapshot(): State {
  if (!state) {
    state = load();
    setLanguage(state.settings.language);
    setCurrency(state.settings.currency);
    setSounds(state.settings.sounds !== false);
  }
  return state;
}

function getServerSnapshot(): State {
  return SEED;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: State) {
  state = next;
  setLanguage(next.settings.language);
  setCurrency(next.settings.currency);
  setSounds(next.settings.sounds !== false);
  persist(next);
  listeners.forEach((l) => l());
}

/** Estado atual fora do React (ex.: logo a seguir a criar um item) */
export function getState(): State {
  return getSnapshot();
}

/** Repõe uma cópia de segurança; devolve false se os dados não forem válidos */
export function restoreState(data: unknown): boolean {
  const s = data as Partial<Stored> | null;
  if (!s || !Array.isArray(s.categories) || !Array.isArray(s.items) || !Array.isArray(s.entries)) {
    return false;
  }
  // uma cópia antiga (sem idioma) fica no idioma que está a ser usado
  commit(generate(migrate(s as Stored, language()), todayISO()));
  return true;
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function syncRecurring() {
  const s = getSnapshot();
  const next = generate(s, todayISO());
  if (next !== s) commit(next);
}

export function updateSettings(patch: Partial<Settings>) {
  const s = getSnapshot();
  const next = { ...s, settings: { ...s.settings, ...patch } };
  // os nomes iniciais (que ninguém mudou) acompanham o idioma
  commit(
    patch.language && patch.language !== s.settings.language
      ? localizeSeeds(next, s.settings.language, patch.language)
      : next,
  );
}

/* Registos */

export function addEntry(e: Omit<Entry, "id">): string {
  const s = getSnapshot();
  const id = newId();
  commit({ ...s, entries: [...s.entries, { ...e, id }] });
  return id;
}

export function updateEntry(id: string, patch: Partial<Omit<Entry, "id">>) {
  const s = getSnapshot();
  commit({
    ...s,
    entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
  });
}

export function deleteEntry(id: string) {
  const s = getSnapshot();
  commit({ ...s, entries: s.entries.filter((e) => e.id !== id) });
}

/** Apaga os registos de um mês (categorias e subscrições ficam) */
export function clearMonth(month: string) {
  const s = getSnapshot();
  commit({ ...s, entries: s.entries.filter((e) => monthKey(e.date) !== month) });
}

/** Apaga todos os registos de sempre (categorias e subscrições ficam) */
export function clearAllEntries() {
  commit({ ...getSnapshot(), entries: [] });
}

/** Apaga tudo o que a app guardou e volta ao estado de uma instalação nova */
export function resetAll() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // sem armazenamento: basta voltar ao estado inicial em memória
  }
  commit(SEED);
}

/* Categorias, subcategorias e itens */

/** Tira itens e tudo o que depende deles (registos e subscrições) */
function withoutItems(s: State, ids: Set<string>): State {
  return {
    ...s,
    items: s.items.filter((i) => !ids.has(i.id)),
    entries: s.entries.filter((e) => !ids.has(e.itemId)),
    recurring: s.recurring.filter((r) => !ids.has(r.itemId)),
  };
}

export function addCategory(name: string): string {
  const s = getSnapshot();
  const category: Category = {
    id: newId(),
    name,
    kind: "expense",
    icon: "tag",
    color: freeColor(s.categories.map((c) => c.color)),
  };
  commit({ ...s, categories: [...s.categories, category] });
  return category.id;
}

export function updateCategory(
  id: string,
  patch: Partial<Pick<Category, "name" | "budget" | "icon" | "color">>,
) {
  const s = getSnapshot();
  commit({
    ...s,
    categories: s.categories.map((c) =>
      c.id !== id ? c : { ...c, ...patch, seed: patch.name && patch.name !== c.name ? undefined : c.seed },
    ),
  });
}

/** Nova ordem das categorias (lista de ids) */
export function reorderCategories(ids: string[]) {
  const s = getSnapshot();
  const byId = new Map(s.categories.map((c) => [c.id, c]));
  const ordered = ids.flatMap((id) => byId.get(id) ?? []);
  if (ordered.length !== s.categories.length) return;
  commit({ ...s, categories: ordered });
}

export function deleteCategory(id: string) {
  const s = getSnapshot();
  const ids = new Set(
    s.items.filter((i) => i.categoryId === id).map((i) => i.id),
  );
  const next = withoutItems(s, ids);
  commit({
    ...next,
    categories: next.categories.filter((c) => c.id !== id),
    subcategories: next.subcategories.filter((x) => x.categoryId !== id),
  });
}

export function addSubcategory(categoryId: string, name: string) {
  const s = getSnapshot();
  commit({
    ...s,
    subcategories: [...s.subcategories, { id: newId(), name, categoryId }],
  });
}

export function renameSubcategory(id: string, name: string) {
  const s = getSnapshot();
  commit({
    ...s,
    subcategories: s.subcategories.map((x) =>
      x.id !== id ? x : { ...x, name, seed: name !== x.name ? undefined : x.seed },
    ),
  });
}

export function deleteSubcategory(id: string) {
  const s = getSnapshot();
  const ids = new Set(
    s.items.filter((i) => i.subcategoryId === id).map((i) => i.id),
  );
  const next = withoutItems(s, ids);
  commit({
    ...next,
    subcategories: next.subcategories.filter((x) => x.id !== id),
  });
}

export function addItem(
  categoryId: string,
  name: string,
  subcategoryId?: string,
): string {
  const s = getSnapshot();
  const id = newId();
  commit({
    ...s,
    items: [...s.items, { id, name, categoryId, subcategoryId }],
  });
  return id;
}

export function renameItem(id: string, name: string) {
  const s = getSnapshot();
  commit({
    ...s,
    items: s.items.map((i) =>
      i.id !== id ? i : { ...i, name, seed: name !== i.name ? undefined : i.seed },
    ),
  });
}

export function deleteItem(id: string) {
  commit(withoutItems(getSnapshot(), new Set([id])));
}

/* Subscrições */

export function addRecurring(r: Omit<Recurring, "id">): string {
  const s = getSnapshot();
  const id = newId();
  commit({ ...s, recurring: [...s.recurring, { ...r, id }] });
  return id;
}

/**
 * Muda o valor e/ou a próxima data. O dia do mês passa a ser o da data escolhida,
 * exceto quando se escolhe o último dia de um mês curto (ex.: 30 nov numa subscrição
 * do dia 31): aí mantém-se o dia 31. Se a próxima data for hoje, regista já.
 */
export function updateRecurring(
  id: string,
  patch: { amount?: number; next?: string },
) {
  const s = getSnapshot();
  const next: State = {
    ...s,
    recurring: s.recurring.map((r) => {
      if (r.id !== id) return r;
      if (!patch.next) return { ...r, ...patch };
      const keepDay =
        isLastDayOfMonth(patch.next) && r.day > dayOfMonth(patch.next);
      return { ...r, ...patch, day: keepDay ? r.day : dayOfMonth(patch.next) };
    }),
  };
  commit(generate(next, todayISO()));
}

export function deleteRecurring(id: string) {
  const s = getSnapshot();
  commit({ ...s, recurring: s.recurring.filter((r) => r.id !== id) });
}
