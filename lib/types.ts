export type Kind = "expense" | "income";

export type Category = {
  id: string;
  name: string;
  kind: Kind;
  /** Orçamento mensal em cêntimos */
  budget?: number;
  /** Chave da cor (ver palette.ts) */
  color?: string;
  /** Chave do ícone (ver components/icons.ts) */
  icon?: string;
  /** Lugar antigo na paleta; só serve para migrar dados de versões anteriores */
  hue?: number;
  /** Categoria inicial: o nome acompanha o idioma enquanto não for mudado */
  seed?: string;
};

/** Grupo dentro de uma categoria (ex.: Carro dentro de Transportes) */
export type Subcategory = {
  id: string;
  name: string;
  categoryId: string;
  seed?: string;
};

/** Sem subcategoryId, o item fica diretamente na categoria */
export type Item = {
  id: string;
  name: string;
  categoryId: string;
  subcategoryId?: string;
  seed?: string;
};

/** amount em cêntimos (inteiro); date no formato YYYY-MM-DD (hora local) */
export type Entry = {
  id: string;
  itemId: string;
  amount: number;
  date: string;
  note?: string;
  /** Preenchido nos registos criados por uma subscrição */
  recurringId?: string;
};

/** Subscrição: repete-se todos os meses no mesmo dia; `next` é a próxima data por registar */
export type Recurring = {
  id: string;
  itemId: string;
  amount: number;
  day: number;
  next: string;
};

export type Theme = "system" | "dark" | "light";

export type Settings = {
  currency: string;
  theme: Theme;
  /** Código de lib/i18n.ts (ex.: "en-US", "pt-PT") */
  language: string;
  /** Para a saudação no Início */
  name?: string;
  /** Já viu a apresentação inicial */
  onboarded?: boolean;
  /** Sons dos botões principais (ligados por omissão) */
  sounds?: boolean;
};

export type State = {
  categories: Category[];
  subcategories: Subcategory[];
  items: Item[];
  entries: Entry[];
  recurring: Recurring[];
  settings: Settings;
};
