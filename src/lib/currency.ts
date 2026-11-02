import Decimal from "decimal.js";
import type { Line, Version, FxAudit } from "../types";
export type Rates = {
  source: string;
  date: string;
  rates: Record<string, number>;
  expiresAt: number;
};
const CACHE = "cargabase-daily-fx-v1";
let active: Rates | null = null;
let pending: Promise<Rates> | null = null;
function valid(s: Rates) {
  return (
    s &&
    typeof s.date === "string" &&
    Number.isFinite(s.expiresAt) &&
    s.rates?.USD === 1 &&
    Object.entries(s.rates).every(
      ([code, v]) =>
        /^[A-Z]{3}$/.test(code) &&
        typeof v === "number" &&
        Number.isFinite(v) &&
        v > 0,
    )
  );
}
export async function dailyRates(force = false): Promise<Rates> {
  if (!force) {
    if (active && active.expiresAt > Date.now()) return active;
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE) || "null");
      if (cached && valid(cached) && cached.expiresAt > Date.now()) {
        active = cached;
        return cached;
      }
    } catch {
      /* Cache optional. */
    }
  }
  if (pending) return pending;
  pending = (async () => {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(12000),
      credentials: "omit",
    });
    if (!response.ok)
      throw new Error(
        "No se pudo consultar la cotización diaria. No se modificó ningún precio.",
      );
    const payload = await response.json();
    const updated = Number(payload.time_last_update_unix) * 1000;
    const next = Number(payload.time_next_update_unix) * 1000;
    if (
      payload.result !== "success" ||
      !Number.isFinite(updated) ||
      !Number.isFinite(next)
    )
      throw new Error(
        "El proveedor no devolvió una cotización válida. No se modificaron tus precios.",
      );
    const value: Rates = {
      source: "ExchangeRate-API · referencia internacional",
      date: new Date(updated).toISOString(),
      rates: payload.rates,
      expiresAt: Math.min(next, updated + 36 * 60 * 60 * 1000),
    };
    if (
      payload.result !== "success" ||
      !valid(value) ||
      value.expiresAt <= Date.now() ||
      updated > Date.now() + 300000
    )
      throw new Error(
        "La cotización recibida está incompleta o vencida. No se modificaron tus importes.",
      );
    active = value;
    try {
      localStorage.setItem(CACHE, JSON.stringify(value));
    } catch {
      /* Conversion does not require local storage. */
    }
    return value;
  })()
    .catch((error) => {
      throw new Error(
        error instanceof Error
          ? error.message
          : "No se pudo obtener el tipo de cambio.",
      );
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}
export function factor(from: string, to: string, snapshot: Rates) {
  if (from === to) return 1;
  const a = snapshot.rates[from],
    b = snapshot.rates[to];
  if (!a || !b)
    throw new Error(
      `La referencia diaria no incluye ${from} o ${to}. No se realizó la conversión.`,
    );
  return new Decimal(b).div(a).toNumber();
}
export function convertPrice(
  price: number,
  from: string,
  to: string,
  snapshot: Rates,
) {
  const value = new Decimal(price).mul(factor(from, to, snapshot)).toNumber();
  if (!Number.isFinite(value) || value < 0)
    throw new Error("El importe convertido no es válido.");
  return value;
}
export function convertLines(lines: Line[], to: string, snapshot: Rates) {
  return lines.map((l) =>
    l.currency === to
      ? { ...l }
      : {
          ...l,
          price: convertPrice(l.price, l.currency, to, snapshot),
          currency: to,
          conversion: {
            original_price: l.price,
            original_currency: l.currency,
            factor: factor(l.currency, to, snapshot),
            rate_date: snapshot.date,
            source: snapshot.source,
          },
        },
  );
}
export function conversionAudit(
  from: string,
  to: string,
  snapshot: Rates,
): FxAudit {
  return {
    from,
    to,
    factor: factor(from, to, snapshot),
    source: snapshot.source,
    rate_date: snapshot.date,
    converted_at: new Date().toISOString(),
    rates: snapshot.rates,
  };
}
export function convertVersion(
  v: Version,
  to: string,
  snapshot: Rates,
): Version {
  return {
    ...v,
    currency: to,
    items: v.items.map((item) => ({
      ...item,
      lines: convertLines(item.lines, to, snapshot),
    })),
    round_step: convertPrice(v.round_step, v.currency, to, snapshot),
    fx_history: [
      ...(v.fx_history || []),
      conversionAudit(v.currency, to, snapshot),
    ],
  };
}
export async function linesInCurrency(lines: Line[], target: string) {
  return lines.some((l) => l.currency !== target)
    ? convertLines(lines, target, await dailyRates())
    : structuredClone(lines);
}
