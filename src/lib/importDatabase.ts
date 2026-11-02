import ExcelJS from "exceljs";
import { calculateItem } from "./calculate";
import type { Activity, Category, Resource, Rule, Item } from "../types";
export type ImportPreview = {
  resources: Resource[];
  activities: (Activity & { import_reference: unknown })[];
  sourceFile: string;
  sourceHash: string;
  totalActivities: number;
  issues: { name: string; row: number; message: string }[];
  currency: string;
  report: {
    name: string;
    original: number;
    calculated: number;
    difference: number;
  }[];
  warnings: string[];
};
export async function readDatabase(
  file: File,
  owner: string,
): Promise<ImportPreview> {
  const book = new ExcelJS.Workbook();
  const buffer = await file.arrayBuffer();
  const sourceHash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  await book.xlsx.load(buffer);
  for (const n of ["APU", "PRECIOS"])
    if (!book.getWorksheet(n))
      throw new Error(
        "Falta la hoja " +
          n +
          ". Se admiten libros con hojas APU y PRECIOS y bloques de análisis compatibles.",
      );
  const apu = book.getWorksheet("APU")!,
    prices = book.getWorksheet("PRECIOS")!;
  const cellValue = (s: ExcelJS.Worksheet, a: string): unknown => {
    const v = s.getCell(a).value;
    if (v && typeof v === "object") {
      if ("error" in v) throw new Error(`${s.name}!${a}: ${v.error}`);
      if ("formula" in v || "sharedFormula" in v) {
        if (v.result === undefined || v.result === null)
          throw new Error(
            `La fórmula ${a} no tiene un resultado guardado. Abrí y guardá una copia recalculada con Excel.`,
          );
        if (typeof v.result === "object" && "error" in v.result)
          throw new Error(
            `${s.name}!${a}: ${v.result.error}. Revisá el insumo y su vínculo con PRECIOS.`,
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
  const num = (s: ExcelJS.Worksheet, a: string, required = false) => {
    const v = cellValue(s, a);
    if (v === undefined || v === null || String(v).trim() === "") {
      if (required)
        throw new Error(`Falta un valor numérico en ${s.name}!${a}.`);
      return 0;
    }
    const n = Number(v);
    if (!Number.isFinite(n))
      throw new Error(
        `Valor numérico inválido en ${s.name}!${a}: ${String(v)}`,
      );
    return n;
  };
  const currency = ["BS", "BS."].includes(text(prices, "A1").toUpperCase())
    ? "BOB"
    : text(prices, "A1").toUpperCase();
  const resources: Resource[] = [],
    activities: ImportPreview["activities"] = [],
    issues: ImportPreview["issues"] = [],
    report: ImportPreview["report"] = [],
    warnings = [
      "La importación agrega actividades e insumos a tu biblioteca privada; no crea proyectos ni presupuestos.",
      "Los valores de fórmulas se leen del último cálculo guardado en Excel; no se ejecutan macros ni fórmulas.",
      "No se impone el redondeo ROUNDUP del Excel. Las diferencias se muestran para revisión.",
      "Se importan los conceptos incluidos en los totales del APU. Si una fila de seguro no participa del total de mano de obra, no se agrega al costo. Revisá las bases y diferencias; no se corrigen fórmulas del libro silenciosamente.",
    ];
  const resourceMap = new Map<string, Resource>();
  const rows = apu.rowCount;
  let totalActivities = 0;
  for (let r = 1; r <= rows; r++) {
    if (!text(apu, "B" + r).includes("FORMULARIO OFERTA")) continue;
    totalActivities++;
    const offset = r - 9;
    let name = `Actividad fila ${r}`;
    const pendingResources: Resource[] = [];
    try {
      name = text(apu, "F" + (offset + 14));
      const unit = text(apu, "F" + (offset + 15));
      if (!name || !unit)
        throw new Error(
          `Falta descripción o unidad en APU!F${offset + 14}:F${offset + 15}.`,
        );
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
            price = num(apu, "H" + j, true),
            quantity = num(apu, "G" + j, true);
          if (price < 0 || quantity < 0)
            throw new Error("Precio o consumo negativo en fila " + j);
          if (!u) throw new Error(`Falta unidad en APU!F${j}.`);
          const key = [description, u, category, price].join("|");
          let resource =
            resourceMap.get(key) ||
            pendingResources.find(
              (x) =>
                [x.description, x.unit, x.category, x.price].join("|") === key,
            );
          if (!resource) {
            resource = {
              id: crypto.randomUUID(),
              owner_id: owner,
              code: `IMP-${sourceHash.slice(0, 12)}-R-${j}`,
              description,
              unit: u,
              price,
              category,
              currency,
            };
            pendingResources.push(resource);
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
      const laborFormula = (apu.getCell("I" + (offset + 40)).formula || "")
        .replace(/[\s$]/g, "")
        .toUpperCase();
      const expectedWithout = `SUM(I${offset + 36}:I${offset + 38})`;
      const expectedWith = `SUM(I${offset + 36}:I${offset + 39})`;
      let laborRules = [social, iva];
      if (laborFormula === expectedWith) {
        const healthFormula = (apu.getCell("I" + (offset + 39)).formula || "")
          .replace(/[\s$]/g, "")
          .toUpperCase();
        const match = healthFormula.match(/\*D([238])$/);
        if (!match)
          throw new Error(
            `Base de seguro no compatible en APU!I${offset + 39}. Requiere revisión.`,
          );
        laborRules.push(
          rule(
            "Seguro de salud",
            "D" + match[1],
            "costo",
            "seleccion",
            [],
            [social, iva],
          ),
        );
      } else if (laborFormula !== expectedWithout) {
        throw new Error(
          `Total de mano de obra no compatible en APU!I${offset + 40}. Requiere revisión.`,
        );
      }
      rule(
        "Herramientas",
        "D4",
        "costo",
        "seleccion",
        ["mano_obra"],
        laborRules,
      );
      rule("Gastos generales", "D5", "costo", "acumulado");
      rule("Utilidad", "D6", "utilidad", "acumulado");
      rule("IT", "D7", "impuesto", "acumulado");
      const original = num(apu, "I" + (offset + 62), true);
      const activity = {
        id: crypto.randomUUID(),
        owner_id: owner,
        code: `IMP-${sourceHash.slice(0, 12)}-A-${r}`,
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
      activities.push(activity);
      for (const resource of pendingResources) {
        resources.push(resource);
        resourceMap.set(
          [
            resource.description,
            resource.unit,
            resource.category,
            resource.price,
          ].join("|"),
          resource,
        );
      }
      report.push({
        name,
        original,
        calculated,
        difference: calculated - original,
      });
    } catch (error) {
      issues.push({ name, row: r, message: (error as Error).message });
    }
  }
  if (!totalActivities)
    throw new Error(
      "No se reconocieron bloques de APU. Este importador admite la estructura de tus libros; no cualquier diseño de Excel.",
    );
  if (!/^[A-Z]{3}$/.test(currency))
    throw new Error(
      "No se reconoce la moneda de PRECIOS!A1. Usá BS/BOB o un código ISO de tres letras.",
    );
  return {
    resources,
    activities,
    currency,
    report,
    warnings,
    sourceFile: file.name,
    sourceHash,
    totalActivities,
    issues,
  };
}
