export const COMMON_CURRENCIES = [
  "BOB",
  "USD",
  "EUR",
  "ARS",
  "BRL",
  "CLP",
  "COP",
  "PEN",
  "PYG",
  "UYU",
  "MXN",
  "CAD",
  "GBP",
  "CHF",
  "CNY",
  "JPY",
];
const names = new Intl.DisplayNames(["es"], { type: "currency" });
export function currencyName(code: string) {
  return `${code} — ${names.of(code) || code}`;
}
export const CURRENCIES = Array.from(
  new Set([
    ...COMMON_CURRENCIES,
    ...(typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("currency")
      : []),
  ]),
).map((code) => ({ code, name: currencyName(code) }));
export const UNITS = [
  ["m", "Metro"],
  ["m²", "Metro cuadrado"],
  ["m³", "Metro cúbico"],
  ["kg", "Kilogramo"],
  ["g", "Gramo"],
  ["t", "Tonelada"],
  ["l", "Litro"],
  ["ml", "Mililitro"],
  ["pza", "Pieza"],
  ["und", "Unidad"],
  ["glb", "Global"],
  ["h", "Hora"],
  ["día", "Día"],
  ["mes", "Mes"],
  ["pto", "Punto"],
  ["bolsa", "Bolsa"],
  ["jgo", "Juego"],
  ["rollo", "Rollo"],
  ["barra", "Barra"],
  ["km", "Kilómetro"],
  ["ha", "Hectárea"],
  ["pie", "Pie"],
  ["pie²", "Pie cuadrado"],
  ["pie³", "Pie cúbico"],
  ["gal", "Galón"],
];
export function normalizeUnit(value: string) {
  const key = value.trim().toLowerCase();
  const aliases: Record<string, string> = {
    m2: "m²",
    m3: "m³",
    hr: "h",
    hrs: "h",
    hora: "h",
    horas: "h",
    lt: "l",
    lts: "l",
    litro: "l",
    litros: "l",
    dia: "día",
    dias: "día",
    días: "día",
    unidad: "und",
    unid: "und",
    pieza: "pza",
    pzas: "pza",
    ton: "t",
    tn: "t",
    global: "glb",
  };
  return aliases[key] || UNITS.find(([k]) => k === key)?.[0] || value.trim();
}
