/** Cores neutras (tons dessaturados) para as categorias; a categoria guarda a chave */
export const COLORS = [
  { key: "blue", name: "Azul", hex: "#8fa8cc" },
  { key: "indigo", name: "Índigo", hex: "#a09fcf" },
  { key: "purple", name: "Roxo", hex: "#b9a0cc" },
  { key: "pink", name: "Rosa", hex: "#cfa0ae" },
  { key: "red", name: "Vermelho", hex: "#cf9a94" },
  { key: "orange", name: "Laranja", hex: "#d2b08e" },
  { key: "yellow", name: "Amarelo", hex: "#cdbf8e" },
  { key: "green", name: "Verde", hex: "#98bda1" },
  { key: "mint", name: "Menta", hex: "#93c4be" },
  { key: "cyan", name: "Ciano", hex: "#92bccf" },
  { key: "brown", name: "Castanho", hex: "#bba48e" },
  { key: "gray", name: "Cinzento", hex: "#a1a1a8" },
];

/** Ordem por omissão (as categorias novas ficam com a primeira cor livre) */
const DEFAULT_ORDER = ["blue", "orange", "mint", "yellow", "pink", "green", "indigo", "red", "purple", "cyan", "brown"];

/** Cinzento de "Outras" no gráfico */
export const OTHER = "#8e8e93";

const HEX = new Map(COLORS.map((c) => [c.key, c.hex]));

export function colorOf(category?: { color?: string }): string {
  return HEX.get(category?.color ?? "") ?? HEX.get("gray")!;
}

/** Cor das versões antigas (posição na paleta) para a chave nova */
export const legacyColor = (hue?: number) =>
  hue === undefined ? "gray" : (DEFAULT_ORDER[hue] ?? "gray");

export function freeColor(used: (string | undefined)[]): string {
  return DEFAULT_ORDER.find((k) => !used.includes(k)) ?? "gray";
}
