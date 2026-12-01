/**
 * Cores das categorias (a categoria guarda a chave). Cada uma parte do tom de uma cor
 * clássica de luxo, de joia ou de corrida; a luminosidade foi acertada para se ler bem
 * no fundo escuro (OKLCH), por isso não são os valores originais.
 */
export const COLORS = [
  { key: "blue", hex: "#4178f0" }, // International Klein Blue #002FA7
  { key: "indigo", hex: "#7e79f5" }, // Majorelle #6050DC
  { key: "purple", hex: "#ab73e4" }, // ametista #9966CC
  { key: "pink", hex: "#e5598e" }, // rubi #E0115F
  { key: "red", hex: "#e64246" }, // Rosso Corsa #E4002B
  { key: "orange", hex: "#f87d3a" }, // laranja Hermès (aprox.) #F37021
  { key: "yellow", hex: "#dbb327" }, // ouro metálico #D4AF37
  { key: "green", hex: "#1c9e63" }, // British racing green #004225
  { key: "mint", hex: "#37c9bf" }, // Tiffany Blue #81D8D0
  { key: "cyan", hex: "#089fd6" }, // cerúleo #007BA7
  { key: "brown", hex: "#c58a55" }, // bronze #CD7F32
  { key: "gray", hex: "#c1bdb5" }, // platina #E5E4E2
] as const;

/** Cores claras (ouro, Tiffany, platina): o símbolo por cima vai escuro em vez de branco */
export const LIGHT_COLORS = new Set(["yellow", "mint", "gray"]);

export type ColorKey = (typeof COLORS)[number]["key"];

/** Ordem por omissão (as categorias novas ficam com a primeira cor livre) */
const DEFAULT_ORDER = ["blue", "orange", "mint", "yellow", "pink", "green", "indigo", "red", "purple", "cyan", "brown"];

const HEX = new Map<string, string>(COLORS.map((c) => [c.key, c.hex]));

export function colorOf(category?: { color?: string }): string {
  return HEX.get(category?.color ?? "") ?? HEX.get("gray")!;
}

/** Cor das versões antigas (posição na paleta) para a chave nova */
export const legacyColor = (hue?: number) =>
  hue === undefined ? "gray" : (DEFAULT_ORDER[hue] ?? "gray");

export function freeColor(used: (string | undefined)[]): string {
  return DEFAULT_ORDER.find((k) => !used.includes(k)) ?? "gray";
}
