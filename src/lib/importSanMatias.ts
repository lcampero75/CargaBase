import ExcelJS from "exceljs";
import { calculateItem } from "./calculate";
import type { Activity, Category, Resource, Rule, Item } from "../types";
export type ImportPreview = {
  resources: Resource[];
  activities: (Activity & { import_reference: unknown })[];
  items: Item[];
  currency: string;
  report: {
    name: string;
    original: number;
    calculated: number;
    difference: number;
  }[];
  warnings: string[];
};
export async function readSanMatias(
  file: File,
  owner: string,
): Promise<ImportPreview> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  for (const n of ["APU", "PRECIOS", "PRESUPUESTO"])
    if (!book.getWorksheet(n))
      throw new Error(
        "Falta la hoja " +
          n +
          ". Este importador admite la estructura de San Matías.",
      );
  const apu = book.getWorksheet("APU")!,
    prices = book.getWorksheet("PRECIOS")!,
    budget = book.getWorksheet("PRESUPUESTO")!;
  const cellValue = (s: ExcelJS.Worksheet, a: string): unknown => {
    const v = s.getCell(a).value;
    if (v && typeof v === "object") {
      if ("error" in v) throw new Error("Error de Excel en " + a);
      if ("formula" in v || "sharedFormula" in v) {
        if (v.result === undefined || v.result === null)
          throw new Error(
            `La fórmula ${a} no tiene un resultado guardado. Abrí y guardá una copia recalculada con Excel.`,
          );
        return v.result;
      }
      if ("richText" in v) return v.richText.map((t) => t.text).join("");
      if ("text" in v) return v.text;
    }
    return v;
  };
  const text = (s: ExcelJS.Worksheet, a: string) =>
    String(cellValue(s, a) ?? "").trim();
  const num = (s: ExcelJS.Worksheet, a: string) => {
    const v = cellValue(s, a);
    if (v === undefined || v === null || String(v).trim() === "") return 0;
    const n = Number(v);
    if (!Number.isFinite(n)) throw new Error("Número inválido en " + a);
    return n;
  };
  const currency =
    text(prices, "A1").toUpperCase() === "BS"
      ? "BOB"
      : text(prices, "A1").toUpperCase();
  const resources: Resource[] = [],
    activities: ImportPreview["activities"] = [],
    items: Item[] = [],
    report: ImportPreview["report"] = [],
    warnings = [
      "Los valores de fórmulas se leen del último cálculo guardado en Excel; no se ejecutan macros ni fórmulas.",
      "No se impone el redondeo ROUNDUP del Excel. Las diferencias se muestran para revisión.",
    ];
  const resourceMap = new Map<string, Resource>();
  const rows = apu.rowCount;
  for (let r = 1; r <= rows; r++) {
    if (!text(apu, "B" + r).includes("FORMULARIO OFERTA")) continue;
    const offset = r - 9,
      name = text(apu, "F" + (offset + 14)),
      unit = text(apu, "F" + (offset + 15));
    if (!name) continue;
    const lines: Activity["lines"] = [];
    for (const [from, to, category] of [
      [21, 27, "material"],
      [32, 35, "mano_obra"],
      [44, 47, "equipo"],
    ] as [number, number, Category][]) {
      for (let j = from + offset; j <= to + offset; j++) {
        const description = text(apu, "C" + j);
        if (!description) continue;
        const u = text(apu, "F" + j),
          price = num(apu, "H" + j),
          quantity = num(apu, "G" + j);
        if (price < 0 || quantity < 0)
          throw new Error("Precio o consumo negativo en fila " + j);
        const key = [description, u, category, price].join("|");
        let resource = resourceMap.get(key);
        if (!resource) {
          resource = {
            id: crypto.randomUUID(),
            owner_id: owner,
            code: `SM-R-${resources.length + 1}`,
            description,
            unit: u,
            price,
            category,
            currency,
          };
          resources.push(resource);
          resourceMap.set(key, resource);
        }
        lines.push({
          resource_id: resource.id,
          description,
          unit: u,
          price,
          quantity,
          category,
          currency,
          notes: [text(apu, "J" + j), text(apu, "K" + j)]
            .filter(Boolean)
            .join(" · "),
        });
      }
    }
    const rules: Rule[] = [];
    const rule = (
      name: string,
      cell: string,
      kind: Rule["kind"],
      base: Rule["base"],
      categories: Category[] = [],
      rule_ids: string[] = [],
    ) => {
      const obj: Rule = {
        id: crypto.randomUUID(),
        name,
        percentage: num(apu, cell) * 100,
        kind,
        base,
        basis: { categories, rule_ids },
      };
      rules.push(obj);
      return obj.id;
    };
    const social = rule("Cargas sociales", "D2", "costo", "mano_obra");
    const iva = rule(
      "IVA mano de obra",
      "D3",
      "impuesto",
      "seleccion",
      ["mano_obra"],
      [social],
    );
    const health = rule(
      "Seguro de salud",
      "D8",
      "costo",
      "seleccion",
      [],
      [social, iva],
    );
    rule(
      "Herramientas",
      "D4",
      "costo",
      "seleccion",
      ["mano_obra"],
      [social, iva, health],
    );
    rule("Gastos generales", "D5", "costo", "acumulado");
    rule("Utilidad", "D6", "utilidad", "acumulado");
    rule("IT", "D7", "impuesto", "acumulado");
    const original = num(apu, "I" + (offset + 62));
    const activity = {
      id: crypto.randomUUID(),
      owner_id: owner,
      code: `SM-A-${activities.length + 1}`,
      description: name,
      unit,
      lines,
      rules,
      import_reference: {
        file: file.name,
        sheet: "APU",
        row: r,
        original_unit_price: original,
        currency,
        imported_at: new Date().toISOString(),
      },
    };
    activities.push(activity);
    const item: Item = {
      id: crypto.randomUUID(),
      activity_id: activity.id,
      description: name,
      unit,
      quantity: 1,
      lines,
      rules,
    };
    const calculated = calculateItem(item, currency).unit.toNumber();
    report.push({
      name,
      original,
      calculated,
      difference: calculated - original,
    });
  }
  for (let r = 5; r <= 22; r++) {
    const name = text(budget, "B" + r);
    if (!name) continue;
    const normalize = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
    const found = activities.filter(
      (a) => normalize(a.description) === normalize(name),
    );
    if (found.length !== 1)
      throw new Error(
        `No se pudo vincular de forma única la partida «${name}». No se importó nada.`,
      );
    const a = found[0];
    items.push({
      id: crypto.randomUUID(),
      activity_id: a.id,
      description: name,
      unit: a.unit,
      quantity: num(budget, "D" + r),
      lines: a.lines,
      rules: a.rules,
    });
  }
  if (activities.length !== 18 || items.length !== 18)
    throw new Error(
      `Se esperaban 18 APU y 18 partidas; se encontraron ${activities.length} y ${items.length}. No se importó nada.`,
    );
  return { resources, activities, items, currency, report, warnings };
}
