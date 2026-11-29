import type { Category, Item, State, Subcategory } from "./types";

const rawCategories: [id: string, name: string, icon: string, color: string][] = [
  ["t212", "T212", "chart", "blue"],
  ["alimentacao", "Alimentação", "food", "orange"],
  ["lazer", "Lazer", "sparkle", "mint"],
  ["prendas", "Prendas", "gift", "yellow"],
  ["propinas", "Propinas", "school", "pink"],
  ["subscricoes", "Subscrições", "card", "green"],
  ["transportes", "Transportes", "bus", "indigo"],
];

/** Categoria onde aparece a lista das subscrições */
export const SUBSCRIPTIONS_ID = "subscricoes";

const categories: Category[] = rawCategories.map(([id, name, icon, color]) => ({
  id,
  name,
  icon,
  color,
  kind: "expense",
}));

/** Ícones das categorias iniciais (para dados guardados antes de haver ícones) */
export const SEED_ICONS: Record<string, string> = Object.fromEntries(
  rawCategories.map(([id, , icon]) => [id, icon]),
);

export const CARRO: Subcategory = {
  id: "transportes-carro",
  name: "Carro",
  categoryId: "transportes",
};

export const GASOLEO_ID = "transportes-gasóleo";

const rows: [categoryId: string, name: string, subcategoryId?: string][] = [
  ["t212", "T212"],
  ["alimentacao", "Continente"],
  ["alimentacao", "Café"],
  ["alimentacao", "Cantina"],
  ["alimentacao", "Comida"],
  ["alimentacao", "Restaurantes"],
  ["lazer", "Barbeiro"],
  ["lazer", "Ginásio"],
  ["lazer", "Bebida"],
  ["prendas", "Prendas"],
  ["propinas", "Propinas"],
  ["transportes", "Uber"],
  ["transportes", "Bus"],
  ["transportes", "Gasóleo", CARRO.id],
];

const items: Item[] = rows.map(([categoryId, name, subcategoryId]) => ({
  id: `${categoryId}-${name.toLowerCase()}`,
  name,
  categoryId,
  subcategoryId,
}));

export const SEED: State = {
  categories,
  subcategories: [CARRO],
  items,
  entries: [],
  recurring: [],
  settings: { currency: "EUR", theme: "dark" },
};
