import { locale } from "./i18n";

/**
 * Todas as moedas em circulação da norma ISO 4217 (lista oficial publicada a 2026-09-17,
 * sem fundos nem metais). O nome em inglês só serve quando o Intl do sistema não conhece o código.
 */
const ISO: [code: string, name: string][] = [
  ["AED", "UAE Dirham"], ["AFN", "Afghani"], ["ALL", "Lek"], ["AMD", "Armenian Dram"],
  ["AOA", "Kwanza"], ["ARS", "Argentine Peso"], ["AUD", "Australian Dollar"],
  ["AWG", "Aruban Florin"], ["AZN", "Azerbaijan Manat"], ["BAM", "Convertible Mark"],
  ["BBD", "Barbados Dollar"], ["BDT", "Taka"], ["BHD", "Bahraini Dinar"], ["BIF", "Burundi Franc"],
  ["BMD", "Bermudian Dollar"], ["BND", "Brunei Dollar"], ["BOB", "Boliviano"],
  ["BRL", "Brazilian Real"], ["BSD", "Bahamian Dollar"], ["BTN", "Ngultrum"], ["BWP", "Pula"],
  ["BYN", "Belarusian Ruble"], ["BZD", "Belize Dollar"], ["CAD", "Canadian Dollar"],
  ["CDF", "Congolese Franc"], ["CHF", "Swiss Franc"], ["CLP", "Chilean Peso"],
  ["CNY", "Yuan Renminbi"], ["COP", "Colombian Peso"], ["CRC", "Costa Rican Colon"],
  ["CUP", "Cuban Peso"], ["CVE", "Cabo Verde Escudo"], ["CZK", "Czech Koruna"],
  ["DJF", "Djibouti Franc"], ["DKK", "Danish Krone"], ["DOP", "Dominican Peso"],
  ["DZD", "Algerian Dinar"], ["EGP", "Egyptian Pound"], ["ERN", "Nakfa"],
  ["ETB", "Ethiopian Birr"], ["EUR", "Euro"], ["FJD", "Fiji Dollar"],
  ["FKP", "Falkland Islands Pound"], ["GBP", "Pound Sterling"], ["GEL", "Lari"],
  ["GHS", "Ghana Cedi"], ["GIP", "Gibraltar Pound"], ["GMD", "Dalasi"], ["GNF", "Guinean Franc"],
  ["GTQ", "Quetzal"], ["GYD", "Guyana Dollar"], ["HKD", "Hong Kong Dollar"], ["HNL", "Lempira"],
  ["HTG", "Gourde"], ["HUF", "Forint"], ["IDR", "Rupiah"], ["ILS", "New Israeli Sheqel"],
  ["INR", "Indian Rupee"], ["IQD", "Iraqi Dinar"], ["IRR", "Iranian Rial"],
  ["ISK", "Iceland Krona"], ["JMD", "Jamaican Dollar"], ["JOD", "Jordanian Dinar"], ["JPY", "Yen"],
  ["KES", "Kenyan Shilling"], ["KGS", "Som"], ["KHR", "Riel"], ["KMF", "Comorian Franc "],
  ["KPW", "North Korean Won"], ["KRW", "Won"], ["KWD", "Kuwaiti Dinar"],
  ["KYD", "Cayman Islands Dollar"], ["KZT", "Tenge"], ["LAK", "Lao Kip"],
  ["LBP", "Lebanese Pound"], ["LKR", "Sri Lanka Rupee"], ["LRD", "Liberian Dollar"],
  ["LSL", "Loti"], ["LYD", "Libyan Dinar"], ["MAD", "Moroccan Dirham"], ["MDL", "Moldovan Leu"],
  ["MGA", "Malagasy Ariary"], ["MKD", "Denar"], ["MMK", "Kyat"], ["MNT", "Tugrik"],
  ["MOP", "Pataca"], ["MRU", "Ouguiya"], ["MUR", "Mauritius Rupee"], ["MVR", "Rufiyaa"],
  ["MWK", "Malawi Kwacha"], ["MXN", "Mexican Peso"], ["MYR", "Malaysian Ringgit"],
  ["MZN", "Mozambique Metical"], ["NAD", "Namibia Dollar"], ["NGN", "Naira"],
  ["NIO", "Cordoba Oro"], ["NOK", "Norwegian Krone"], ["NPR", "Nepalese Rupee"],
  ["NZD", "New Zealand Dollar"], ["OMR", "Rial Omani"], ["PAB", "Balboa"], ["PEN", "Sol"],
  ["PGK", "Kina"], ["PHP", "Philippine Peso"], ["PKR", "Pakistan Rupee"], ["PLN", "Zloty"],
  ["PYG", "Guarani"], ["QAR", "Qatari Rial"], ["RON", "Romanian Leu"], ["RSD", "Serbian Dinar"],
  ["RUB", "Russian Ruble"], ["RWF", "Rwanda Franc"], ["SAR", "Saudi Riyal"],
  ["SBD", "Solomon Islands Dollar"], ["SCR", "Seychelles Rupee"], ["SDG", "Sudanese Pound"],
  ["SEK", "Swedish Krona"], ["SGD", "Singapore Dollar"], ["SHP", "Saint Helena Pound"],
  ["SLE", "Leone"], ["SOS", "Somali Shilling"], ["SRD", "Surinam Dollar"],
  ["SSP", "South Sudanese Pound"], ["STN", "Dobra"], ["SVC", "El Salvador Colon"],
  ["SYP", "Syrian Pound"], ["SZL", "Lilangeni"], ["THB", "Baht"], ["TJS", "Somoni"],
  ["TMT", "Turkmenistan New Manat"], ["TND", "Tunisian Dinar"], ["TOP", "Pa’anga"],
  ["TRY", "Turkish Lira"], ["TTD", "Trinidad and Tobago Dollar"], ["TWD", "New Taiwan Dollar"],
  ["TZS", "Tanzanian Shilling"], ["UAH", "Hryvnia"], ["UGX", "Uganda Shilling"],
  ["USD", "US Dollar"], ["UYU", "Peso Uruguayo"], ["UZS", "Uzbekistan Sum"],
  ["VED", "Bolívar Soberano"], ["VES", "Bolívar Soberano"], ["VND", "Dong"], ["VUV", "Vatu"],
  ["WST", "Tala"], ["XAF", "CFA Franc BEAC"], ["XCD", "East Caribbean Dollar"],
  ["XCG", "Caribbean Guilder"], ["XOF", "CFA Franc BCEAO"], ["XPF", "CFP Franc"],
  ["YER", "Yemeni Rial"], ["ZAR", "Rand"], ["ZMW", "Zambian Kwacha"], ["ZWG", "Zimbabwe Gold"],
];

export const CURRENCY_CODES = ISO.map(([code]) => code);

/** As mais usadas aparecem primeiro na lista */
export const COMMON_CURRENCIES = ["EUR", "USD", "GBP", "BRL", "CHF", "JPY"];

const ISO_NAMES = new Map(ISO);

/** Nome da moeda na língua da app ("Euro", "Dólar dos EUA", ...) */
export function currencyName(code: string): string {
  try {
    const name = new Intl.DisplayNames([locale()], { type: "currency" }).of(code);
    if (name && name !== code) return name[0].toLocaleUpperCase(locale()) + name.slice(1);
  } catch {
    // Intl sem nomes de moedas: fica o nome da norma
  }
  return ISO_NAMES.get(code) ?? code;
}

let currency = "EUR";
const formats = new Map<string, Intl.NumberFormat>();

function formatter(options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const id = `${locale()}|${currency}|${JSON.stringify(options)}`;
  let f = formats.get(id);
  if (!f) {
    // um código que o sistema não conheça aparece como "XCG 1,50" (o Intl não falha)
    f = new Intl.NumberFormat(locale(), { style: "currency", currency, ...options });
    formats.set(id, f);
  }
  return f;
}

/** Chamado pelo store sempre que a moeda das definições muda */
export function setCurrency(code: string) {
  currency = code;
}

export const formatMoney = (cents: number) => formatter().format(cents / 100);

/** Para eixos: valores inteiros ("€250", "250 €") */
export const formatWhole = (cents: number) =>
  formatter({ maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(Math.round(cents / 100));

/** Símbolo e lado onde fica ("€" depois em pt-PT, antes em en-US) */
export function currencyAffix(): { symbol: string; before: boolean } {
  const parts = formatter().formatToParts(1);
  const at = parts.findIndex((p) => p.type === "currency");
  const number = parts.findIndex((p) => p.type === "integer");
  return { symbol: parts[at]?.value ?? currency, before: at >= 0 && at < number };
}

export const currencySymbol = () => currencyAffix().symbol;

/** Casas decimais da moeda (0 no iene, 2 no euro) — o teclado não deixa passar disto */
export const currencyDecimals = () =>
  Math.min(formatter().resolvedOptions().maximumFractionDigits ?? 2, 2);

/** Separador decimal da língua ("," ou ".") */
export function decimalSeparator(): string {
  return new Intl.NumberFormat(locale()).formatToParts(1.5).find((p) => p.type === "decimal")?.value ?? ".";
}

/** Um algarismo com o sistema numérico da língua (ex.: bengali) */
export function digit(d: string): string {
  return /^\d$/.test(d) ? new Intl.NumberFormat(locale(), { useGrouping: false }).format(Number(d)) : d;
}

/** "6.90", "6,90" -> 690. Devolve 0 se for inválido. */
export function parseAmount(text: string): number {
  const n = Number(text.trim().replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** 690 -> "6.90" (texto interno do teclado; o ecrã mostra o separador da língua) */
export function amountToText(cents: number): string {
  const decimals = currencyDecimals();
  return (cents / 100).toFixed(decimals);
}

/** 690 -> "6,90" num campo de texto, com o separador da língua */
export const amountToField = (cents: number) =>
  amountToText(cents).replace(".", decimalSeparator());

export function percent(part: number, total: number): string {
  return new Intl.NumberFormat(locale(), { style: "percent", maximumFractionDigits: 0 }).format(
    total > 0 ? part / total : 0,
  );
}
