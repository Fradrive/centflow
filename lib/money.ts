export const CURRENCIES = [
  { code: "EUR", name: "Euro" },
  { code: "USD", name: "Dólar americano" },
  { code: "GBP", name: "Libra esterlina" },
  { code: "BRL", name: "Real brasileiro" },
  { code: "CHF", name: "Franco suíço" },
];

let format = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
let symbol = "€";

/** Chamado pelo store sempre que a moeda das definições muda */
export function setCurrency(code: string) {
  format = new Intl.NumberFormat("pt-PT", { style: "currency", currency: code });
  symbol =
    format.formatToParts(0).find((p) => p.type === "currency")?.value ?? code;
}

export const formatMoney = (cents: number) => format.format(cents / 100);

export const currencySymbol = () => symbol;

/** Para eixos: valores inteiros, "250 €" */
export const formatWhole = (cents: number) =>
  `${Math.round(cents / 100)} ${symbol}`;

/** "6,90" ou "6.9" -> 690. Devolve 0 se for inválido. */
export function parseAmount(text: string): number {
  const n = Number(text.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** 690 -> "6,90" (para preencher campos ao editar) */
export function amountToText(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : "0%";
}
