import Decimal from "decimal.js";
import { calculateBudget } from "./calculate.ts";
import type { Version } from "../types";

export const costKeys = ["material", "mano_obra", "equipo", "expenses", "profit", "taxes", "adjustment"] as const;
export const costLabels = {
  material: "Materiales", mano_obra: "Mano de obra", equipo: "Equipos",
  expenses: "Gastos y GG", profit: "Utilidad", taxes: "Impuestos", adjustment: "Mayoración / redondeo",
};
const zero = () => Object.fromEntries(costKeys.map(key => [key, new Decimal(0)])) as Record<typeof costKeys[number], Decimal>;

export function budgetBreakdown(version: Version, calculated = calculateBudget(version)) {
  const rows = version.items.map((item, index) => {
    const value = calculated.rows[index];
    return {
      id: item.id, description: item.description, quantity: item.quantity, unit: item.unit,
      material: value.material.mul(item.quantity),
      mano_obra: value.mano_obra.mul(item.quantity),
      equipo: value.equipo.mul(item.quantity),
      expenses: value.details.filter(rule => rule.kind === "costo")
        .reduce((sum, rule) => sum.add(rule.amount), new Decimal(0)).mul(item.quantity),
      profit: value.profit, taxes: value.taxes,
      adjustment: value.adjustment.mul(item.quantity), total: value.subtotal,
    };
  });
  const general = {...zero(), total: new Decimal(0)};
  for (const rule of calculated.generalDetails) {
    const key = rule.kind === "costo" ? "expenses" : rule.kind === "utilidad" ? "profit" : "taxes";
    general[key] = general[key].add(rule.amount);
    general.total = general.total.add(rule.amount);
  }
  const totals = {...zero(), total: calculated.total};
  for (const key of costKeys) {
    totals[key] = rows.reduce((sum, row) => sum.add(row[key]), general[key]);
  }
  return {rows, general, totals, generalDetails: calculated.generalDetails};
}
