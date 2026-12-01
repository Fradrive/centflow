import { DEFAULT_LANGUAGE, tIn, type Key } from "./i18n";
import type { Category, Item, State, Subcategory } from "./types";

/** Nome inicial de uma chave "seed" (ex.: "food" -> "Food" em inglês) */
const seedName = (seed: string, language = DEFAULT_LANGUAGE) =>
  tIn(language, `seed.${seed}` as Key);

/** Categoria onde aparece a lista das subscrições (o id ficou o da primeira versão) */
export const SUBSCRIPTIONS_ID = "subscricoes";

/*
 * Instalação nova: categorias genéricas, para qualquer pessoa.
 * [id, chave do nome, ícone, cor] e os itens de cada uma.
 */
const START: [id: string, seed: string, icon: string, color: string, items: string[]][] = [
  ["food", "food", "food", "orange", ["groceries", "restaurants", "coffee"]],
  ["transport", "transport", "bus", "blue", ["transit", "fuel", "taxi"]],
  ["home", "home", "home", "indigo", ["rent", "bills"]],
  ["shopping", "shopping", "cart", "pink", ["clothes", "gifts"]],
  ["health", "health", "health", "red", ["pharmacy", "gym"]],
  ["leisure", "leisure", "movie", "purple", ["cinema", "drinks"]],
  [SUBSCRIPTIONS_ID, "subscriptions", "repeat", "green", ["streaming", "music"]],
];

const categories: Category[] = START.map(([id, seed, icon, color]) => ({
  id,
  name: seedName(seed),
  icon,
  color,
  kind: "expense",
  seed,
}));

const items: Item[] = START.flatMap(([categoryId, , , , list]) =>
  list.map((seed) => ({ id: `${categoryId}-${seed}`, name: seedName(seed), categoryId, seed })),
);

export const SEED: State = {
  categories,
  subcategories: [],
  items,
  entries: [],
  recurring: [],
  settings: { currency: "EUR", theme: "dark", language: DEFAULT_LANGUAGE },
};

/*
 * Dados da primeira versão (as categorias do Francisco, em português). Servem só para
 * migrar o que já estava guardado: ícones, a subcategoria Carro e as chaves dos nomes.
 */

/** Ícones das categorias da primeira versão (dados guardados antes de haver ícones) */
export const SEED_ICONS: Record<string, string> = {
  t212: "chart",
  alimentacao: "food",
  lazer: "sparkle",
  prendas: "gift",
  propinas: "school",
  subscricoes: "card",
  transportes: "bus",
};

export const CARRO: Subcategory = {
  id: "transportes-carro",
  name: seedName("car"),
  categoryId: "transportes",
  seed: "car",
};

export const GASOLEO_ID = "transportes-gasóleo";

/** Chave do nome de cada id antigo (para os nomes acompanharem o idioma) */
const LEGACY_KEYS = new Map<string, string>([
  ["alimentacao", "food"],
  ["lazer", "leisure"],
  ["prendas", "gifts"],
  ["propinas", "tuition"],
  ["subscricoes", "subscriptions"],
  ["transportes", "transport"],
  [CARRO.id, "car"],
  ["alimentacao-café", "coffee"],
  ["alimentacao-cantina", "canteen"],
  ["alimentacao-comida", "meals"],
  ["alimentacao-restaurantes", "restaurants"],
  ["lazer-barbeiro", "barber"],
  ["lazer-ginásio", "gym"],
  ["lazer-bebida", "drinks"],
  ["prendas-prendas", "gifts"],
  ["propinas-propinas", "tuition"],
  ["transportes-bus", "bus"],
  [GASOLEO_ID, "diesel"],
]);

type Named = { id: string; name: string; seed?: string };

/** Marca como "seed" o que ainda tem o nome inicial na língua `language` */
export function markSeeds(state: State, language: string): State {
  const mark = <T extends Named>(x: T): T => {
    const seed = x.seed ?? LEGACY_KEYS.get(x.id);
    return seed && x.name === seedName(seed, language) ? { ...x, seed } : x;
  };
  return {
    ...state,
    categories: state.categories.map(mark),
    subcategories: state.subcategories.map(mark),
    items: state.items.map(mark),
  };
}

/** Passa os nomes iniciais (os que ninguém mudou) para outra língua */
export function localizeSeeds(state: State, from: string, to: string): State {
  if (from === to) return state;
  const swap = <T extends Named>(x: T): T =>
    x.seed && x.name === seedName(x.seed, from) ? { ...x, name: seedName(x.seed, to) } : x;
  return {
    ...state,
    categories: state.categories.map(swap),
    subcategories: state.subcategories.map(swap),
    items: state.items.map(swap),
  };
}
