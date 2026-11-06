import Decimal from "decimal.js";
import type { Item, Rule, Version } from "../types";
const d = (n: number) => new Decimal(n);
export function rulesTotal(base: Record<string, Decimal>, rules: Rule[]) {
  let total = base.directo;
  let profit = d(0);
  let taxes = d(0);
  const applied: Record<string, Decimal> = {};
  const details: {
    id: string;
    name: string;
    base: Decimal;
    amount: Decimal;
    percentage: number;
    kind: Rule["kind"];
  }[] = [];
  for (const rule of rules) {
    const selected =
      rule.base === "seleccion"
        ? (rule.basis?.categories || [])
            .reduce((a, k) => a.add(base[k]), d(0))
            .add(
              (rule.basis?.rule_ids || []).reduce((a, k) => {
                if (!applied[k])
                  throw new Error(
                    "Base de cálculo inválida: un concepto depende de otro posterior o inexistente.",
                  );
                return a.add(applied[k]);
              }, d(0)),
            )
        : rule.base === "acumulado"
          ? total
          : base[rule.base];
    const amount = selected.mul(rule.percentage).div(100);
    applied[rule.id] = amount;
    details.push({
      id: rule.id,
      name: rule.name,
      base: selected,
      amount,
      percentage: rule.percentage,
      kind: rule.kind,
    });
    total = total.add(amount);
    if (rule.kind === "utilidad") profit = profit.add(amount);
    if (rule.kind === "impuesto") taxes = taxes.add(amount);
  }
  return { total, profit, taxes, details };
}
export function calculateItem(
  item: Item,
  currency: string,
  markup = 0,
  step = 0,
) {
  const base = { material: d(0), mano_obra: d(0), equipo: d(0), directo: d(0) };
  for (const line of item.lines) {
    if (line.currency !== currency)
      throw new Error(
        `El insumo «${line.description}» está en ${line.currency}; el presupuesto está en ${currency}. Usá la conversión de moneda antes de incorporarlo.`,
      );
    base[line.category] = base[line.category].add(
      d(line.quantity).mul(line.price),
    );
  }
  base.directo = base.material.add(base.mano_obra).add(base.equipo);
  const result = rulesTotal(base, item.rules);
  const marked = result.total.mul(d(1).add(d(markup).div(100)));
  const unit = step > 0 ? marked.div(step).ceil().mul(step) : marked;
  const adjustment = unit.sub(result.total);
  return {
    ...base,
    ...result,
    unit,
    adjustment,
    subtotal: unit.mul(item.quantity),
    profit: result.profit.mul(item.quantity),
    taxes: result.taxes.mul(item.quantity),
  };
}
export function calculateBudget(v: Version) {
  const rows = v.items.map((i) =>
    calculateItem(i, v.currency, v.markup, v.round_step),
  );
  const sum = (f: (r: ReturnType<typeof calculateItem>, i: Item) => Decimal) =>
    rows.reduce((a, r, index) => a.add(f(r, v.items[index])), d(0));
  const base = {
    material: sum((r, i) => r.material.mul(i.quantity)),
    mano_obra: sum((r, i) => r.mano_obra.mul(i.quantity)),
    equipo: sum((r, i) => r.equipo.mul(i.quantity)),
    directo: d(0),
  };
  base.directo = sum((r) => r.subtotal);
  const result = rulesTotal(base, v.rules);
  const explicitProfit = sum((r) => r.profit).add(result.profit);
  const adjustment = sum((r, i) => r.adjustment.mul(i.quantity));
  return {
    rows,
    ...base,
    total: result.total,
    explicitProfit,
    generalDetails: result.details,
    adjustment,
    margin: result.total.isZero()
      ? d(0)
      : explicitProfit.div(result.total).mul(100),
  };
}
export const money = (n: number | Decimal, currency: string) =>
  new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(n));
export function validCurrency(s: string) {
  try {
    return (
      /^[A-Z]{3}$/.test(s) &&
      new Intl.NumberFormat("es", {
        style: "currency",
        currency: s,
      }).resolvedOptions().currency === s
    );
  } catch {
    return false;
  }
}

