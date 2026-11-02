import ExcelJS from "exceljs";
import Decimal from "decimal.js";
import { calculateBudget } from "./calculate";
import type { Version, Rule } from "../types";
export type ExportContext = {
  projectName: string;
  budgetName: string;
  location: string;
  client: string;
};
const GREEN = "FF21594A",
  LIGHT = "FFEAF0E6",
  GRAY = "FFEEF0EC";
const categoryLabels = {
  material: "MATERIALES",
  mano_obra: "MANO DE OBRA",
  equipo: "EQUIPOS, MAQUINARIA Y HERRAMIENTAS",
};
export function createBudgetWorkbook(v: Version, ctx: ExportContext) {
  const calculated = calculateBudget(v);
  const book = new ExcelJS.Workbook();
  book.creator = "CargaBase";
  book.created = new Date();
  book.title = ctx.projectName;
  const budget = book.addWorksheet("PRESUPUESTO");
  const breakdown = book.addWorksheet("DESGLOSE");
  const apu = book.addWorksheet("APU");
  const notes = book.addWorksheet("RESUMEN");
  const moneyFormat = `#,##0.00 "${v.currency}"`;
  function setup(s: ExcelJS.Worksheet) {
    s.columns = [
      { width: 7 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 11 },
      { width: 15 },
      { width: 19 },
      { width: 22 },
    ];
    s.pageSetup = {
      paperSize: 9,
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.25,
        right: 0.25,
        top: 0.35,
        bottom: 0.35,
        header: 0.15,
        footer: 0.15,
      },
    };
    s.headerFooter.oddFooter = "CargaBase · &A | Página &P de &N";
    s.views = [{ showGridLines: false }];
  }
  [budget, breakdown, apu, notes].forEach(setup);
  function merged(
    s: ExcelJS.Worksheet,
    row: number,
    first: number,
    last: number,
    value: string,
    fill?: string,
  ) {
    if (first !== last) s.mergeCells(row, first, row, last);
    const c = s.getCell(row, first);
    c.value = value;
    c.font = {
      name: "Arial",
      size: 10,
      bold: true,
      color: { argb: fill === GREEN ? "FFFFFFFF" : "FF25382D" },
    };
    c.alignment = { vertical: "middle", wrapText: true };
    if (fill)
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    s.getRow(row).height = 25;
  }
  function formula(
    s: ExcelJS.Worksheet,
    row: number,
    col: number,
    expression: string,
    result: Decimal | number,
  ) {
    const c = s.getCell(row, col);
    c.value = { formula: expression, result: Number(result) };
    c.numFmt = moneyFormat;
    return c;
  }
  function projectHeader(s: ExcelJS.Worksheet, title: string) {
    merged(s, 1, 1, 9, title, GREEN);
    merged(s, 2, 1, 9, ctx.projectName);
    merged(
      s,
      3,
      1,
      9,
      `Cliente: ${ctx.client || "—"} · Ubicación: ${ctx.location || "—"}`,
    );
    merged(
      s,
      4,
      1,
      9,
      `Moneda: ${v.currency} · Versión ${v.number} · ${v.status} · Plazo previsto ${v.duration_days} días calendario`,
    );
  }
  projectHeader(budget, "PRESUPUESTO DE OBRA");
  projectHeader(breakdown, "DESGLOSE DE COSTOS");
  projectHeader(notes, "RESUMEN DEL PRESUPUESTO");
  const activityCells: {
    unit: number;
    categories: Record<string, number>;
    ruleCells: Record<string, number>;
  }[] = [];
  let row = 1;
  v.items.forEach((item, index) => {
    const start = row;
    const result = calculated.rows[index];
    merged(apu, row++, 1, 9, "ANÁLISIS DE PRECIOS UNITARIOS", GREEN);
    merged(apu, row++, 1, 9, `PROYECTO: ${ctx.projectName}`);
    merged(apu, row, 1, 9, `ACTIVIDAD ${index + 1}: ${item.description}`);
    apu.getRow(row++).height = 40;
    merged(
      apu,
      row++,
      1,
      9,
      `UNIDAD: ${item.unit} · MONEDA: ${v.currency} · CANTIDAD DE OBRA: ${item.quantity}`,
    );
    row++;
    const groupRefs: Record<string, number> = {};
    Object.entries(categoryLabels).forEach(
      ([category, label], categoryIndex) => {
        merged(apu, row++, 1, 9, `${categoryIndex + 1}. ${label}`, LIGHT);
        apu.getCell(row, 1).value = "N.º";
        merged(apu, row, 2, 5, "DESCRIPCIÓN");
        ["UNIDAD", "CONSUMO", "PRECIO UNITARIO", "COSTO"].forEach(
          (label, i) => {
            apu.getCell(row, i + 6).value = label;
            apu.getCell(row, i + 6).font = { bold: true, size: 9 };
          },
        );
        apu.getRow(row++).height = 25;
        const first = row;
        item.lines
          .filter((l) => l.category === category)
          .forEach((line, i) => {
            apu.getCell(row, 1).value = i + 1;
            merged(apu, row, 2, 5, line.description);
            apu.getRow(row).height = Math.max(
              28,
              Math.ceil(line.description.length / 65) * 14,
            );
            apu.getCell(row, 6).value = line.unit;
            apu.getCell(row, 7).value = line.quantity;
            apu.getCell(row, 7).numFmt = "0.########";
            apu.getCell(row, 8).value = line.price;
            apu.getCell(row, 8).numFmt = moneyFormat;
            formula(
              apu,
              row,
              9,
              `G${row}*H${row}`,
              new Decimal(line.quantity).mul(line.price),
            );
            row++;
            if (line.notes) {
              merged(apu, row, 2, 9, `Observación: ${line.notes}`);
              apu.getRow(row++).height = 28;
            }
          });
        if (row === first) {
          merged(apu, row++, 2, 9, "Sin recursos en esta categoría");
        }
        merged(apu, row, 1, 8, `SUBTOTAL ${label}`, GRAY);
        formula(
          apu,
          row,
          9,
          `SUM(I${first}:I${row - 1})`,
          result[category as keyof typeof categoryLabels],
        );
        groupRefs[category] = row++;
        row++;
      },
    );
    merged(apu, row, 1, 8, "COSTO DIRECTO UNITARIO", LIGHT);
    formula(
      apu,
      row,
      9,
      Object.values(groupRefs)
        .map((r) => `I${r}`)
        .join("+"),
      result.directo,
    );
    const directRow = row++;
    row++;
    merged(
      apu,
      row++,
      1,
      9,
      "4. GASTOS ADICIONALES, UTILIDAD E IMPUESTOS",
      LIGHT,
    );
    merged(apu, row, 1, 6, "CONCEPTO");
    apu.getCell(row, 7).value = "%";
    apu.getCell(row, 8).value = "BASE DE CÁLCULO";
    apu.getCell(row++, 9).value = "IMPORTE";
    const ruleCells: Record<string, number> = {};
    item.rules.forEach((rule, i) => {
      const detail = result.details[i];
      merged(apu, row, 1, 6, rule.name);
      apu.getCell(row, 7).value = rule.percentage;
      apu.getCell(row, 7).numFmt = '0.####"%"';
      const base =
        rule.base === "directo"
          ? `I${directRow}`
          : rule.base === "acumulado"
            ? [
                `I${directRow}`,
                ...Object.values(ruleCells).map((r) => `I${r}`),
              ].join("+")
            : rule.base === "seleccion"
              ? [
                  ...(rule.basis?.categories || []).map(
                    (c) => `I${groupRefs[c]}`,
                  ),
                  ...(rule.basis?.rule_ids || []).map(
                    (id) => `I${ruleCells[id]}`,
                  ),
                ].join("+") || "0"
              : `I${groupRefs[rule.base]}`;
      formula(apu, row, 8, base, detail.base);
      formula(apu, row, 9, `H${row}*G${row}/100`, detail.amount);
      ruleCells[rule.id] = row++;
    });
    merged(apu, row, 1, 8, "PRECIO UNITARIO ANTES DE AJUSTES", LIGHT);
    formula(
      apu,
      row,
      9,
      [`I${directRow}`, ...Object.values(ruleCells).map((r) => `I${r}`)].join(
        "+",
      ),
      result.total,
    );
    const before = row++;
    merged(apu, row, 1, 7, "MAYORACIÓN ADICIONAL");
    apu.getCell(row, 8).value = v.markup;
    apu.getCell(row, 8).numFmt = '0.####"%"';
    formula(
      apu,
      row,
      9,
      `I${before}*H${row}/100`,
      result.total.mul(v.markup).div(100),
    );
    const markup = row++;
    merged(apu, row, 1, 8, "PRECIO CON MAYORACIÓN");
    formula(
      apu,
      row,
      9,
      `I${before}+I${markup}`,
      result.total.mul(new Decimal(1).add(new Decimal(v.markup).div(100))),
    );
    const marked = row++;
    merged(apu, row, 1, 8, "REDONDEO: MÚLTIPLO ELEGIDO (0 = SIN REDONDEO)");
    apu.getCell(row, 9).value = v.round_step;
    apu.getCell(row, 9).numFmt = moneyFormat;
    const rounding = row++;
    merged(apu, row, 1, 8, "PRECIO UNITARIO FINAL", GREEN);
    formula(
      apu,
      row,
      9,
      v.round_step > 0 ? `CEILING(I${marked},I${rounding})` : `I${marked}`,
      result.unit,
    );
    apu.getCell(row, 9).font = { bold: true, size: 12 };
    const unit = row++;
    merged(apu, row, 1, 8, "AJUSTE POR MAYORACIÓN Y REDONDEO");
    formula(apu, row, 9, `I${unit}-I${before}`, result.adjustment);
    row++;
    merged(apu, row, 1, 8, `PRECIO PARCIAL · ${item.quantity} ${item.unit}`);
    formula(apu, row, 9, `I${unit}*${item.quantity}`, result.subtotal);
    row++;
    activityCells.push({ unit, categories: groupRefs, ruleCells });
    apu.getRow(row).addPageBreak();
    row += 3;
    const rowIndex = index + 7;
    budget.getCell(rowIndex, 1).value = index + 1;
    merged(budget, rowIndex, 2, 5, item.description);
    budget.getRow(rowIndex).height = Math.max(
      30,
      Math.ceil(item.description.length / 60) * 15,
    );
    budget.getCell(rowIndex, 6).value = item.unit;
    budget.getCell(rowIndex, 7).value = item.quantity;
    formula(budget, rowIndex, 8, `'APU'!I${unit}`, result.unit);
    formula(budget, rowIndex, 9, `G${rowIndex}*H${rowIndex}`, result.subtotal);
    // Link descriptions to the corresponding form without inventing a short worksheet name.
    budget.getCell(rowIndex, 2).value = {
      text: item.description,
      hyperlink: `#'APU'!A${start}`,
    };
  });
  merged(budget, 6, 1, 1, "ÍTEM", LIGHT);
  merged(budget, 6, 2, 5, "DESCRIPCIÓN", LIGHT);
  ["UNIDAD", "CANTIDAD", "PRECIO UNITARIO", "PRECIO PARCIAL"].forEach(
    (text, i) => (budget.getCell(6, i + 6).value = text),
  );
  const breakdownHeaders = [
    "ÍTEM",
    "ACTIVIDAD",
    "MATERIALES",
    "MANO DE OBRA",
    "EQUIPOS",
    "GASTOS ADICIONALES",
    "UTILIDAD",
    "IMPUESTOS",
    "MAYORACIÓN / REDONDEO",
  ];
  breakdown.getRow(6).values = breakdownHeaders;
  breakdown.getRow(6).font = { bold: true, size: 9 };
  breakdown.getRow(6).height = 35;
  breakdown.getRow(6).alignment = { wrapText: true };
  v.items.forEach((item, index) => {
    const r = index + 7;
    const value = calculated.rows[index];
    const refs = activityCells[index];
    breakdown.getCell(r, 1).value = index + 1;
    breakdown.getCell(r, 2).value = item.description;
    breakdown.getCell(r, 2).alignment = { wrapText: true };
    breakdown.getRow(r).height = 40;
    ["material", "mano_obra", "equipo"].forEach((category, i) =>
      formula(
        breakdown,
        r,
        i + 3,
        `'APU'!I${refs.categories[category]}*'PRESUPUESTO'!G${r}`,
        value[category as keyof typeof categoryLabels].mul(item.quantity),
      ),
    );
    const amounts = (kind: Rule["kind"]) =>
      item.rules
        .filter((rule) => rule.kind === kind)
        .map((rule) => `'APU'!I${refs.ruleCells[rule.id]}`)
        .join("+") || "0";
    formula(
      breakdown,
      r,
      6,
      `(${amounts("costo")})*'PRESUPUESTO'!G${r}`,
      value.total
        .sub(value.directo)
        .mul(item.quantity)
        .sub(value.profit)
        .sub(value.taxes),
    );
    formula(
      breakdown,
      r,
      7,
      `(${amounts("utilidad")})*'PRESUPUESTO'!G${r}`,
      value.profit,
    );
    formula(
      breakdown,
      r,
      8,
      `(${amounts("impuesto")})*'PRESUPUESTO'!G${r}`,
      value.taxes,
    );
    formula(
      breakdown,
      r,
      9,
      `'PRESUPUESTO'!I${r}-(${["C", "D", "E", "F", "G", "H"].map((c) => `${c}${r}`).join("+")})`,
      value.adjustment.mul(item.quantity),
    );
  });
  const last = 6 + v.items.length;
  const totalsRow = Math.max(7, last + 1);
  ["C", "D", "E"].forEach((col, i) => {
    const key = ["material", "mano_obra", "equipo"][
      i
    ] as keyof typeof categoryLabels;
    formula(
      breakdown,
      totalsRow,
      i + 3,
      last >= 7 ? `SUM(${col}7:${col}${last})` : "0",
      calculated[key],
    );
  });
  merged(breakdown, totalsRow, 1, 2, "TOTALES", LIGHT);
  let br = totalsRow + 1;
  merged(budget, br, 1, 8, "SUBTOTAL DE PARTIDAS", LIGHT);
  formula(
    budget,
    br,
    9,
    last >= 7 ? `SUM(I7:I${last})` : "0",
    calculated.directo,
  );
  const budgetBase = br++;
  const generalRefs: Record<string, number> = {};
  const detailRows = calculated.total; // total already includes all ordered budget percentages.
  // Reuse the calculation engine's exact rule amounts for workbook cached results.
  const generalAmounts: Record<string, Decimal> = {};
  let running = calculated.directo;
  v.rules.forEach((rule) => {
    const base =
      rule.base === "directo"
        ? calculated.directo
        : rule.base === "acumulado"
          ? running
          : rule.base === "seleccion"
            ? (rule.basis?.categories || [])
                .reduce((sum, k) => sum.add(calculated[k]), new Decimal(0))
                .add(
                  (rule.basis?.rule_ids || []).reduce(
                    (sum, id) => sum.add(generalAmounts[id]),
                    new Decimal(0),
                  ),
                )
            : calculated[rule.base];
    const amount = base.mul(rule.percentage).div(100);
    generalAmounts[rule.id] = amount;
    running = running.add(amount);
    merged(budget, br, 1, 6, rule.name);
    budget.getCell(br, 7).value = rule.percentage;
    budget.getCell(br, 7).numFmt = '0.####"%"';
    const baseRef =
      rule.base === "directo"
        ? `I${budgetBase}`
        : rule.base === "acumulado"
          ? [
              `I${budgetBase}`,
              ...Object.values(generalRefs).map((r) => `I${r}`),
            ].join("+")
          : rule.base === "seleccion"
            ? [
                ...(rule.basis?.categories || []).map(
                  (k) =>
                    `'DESGLOSE'!${{ material: "C", mano_obra: "D", equipo: "E" }[k]}${totalsRow}`,
                ),
                ...(rule.basis?.rule_ids || []).map(
                  (id) => `I${generalRefs[id]}`,
                ),
              ].join("+") || "0"
            : `'DESGLOSE'!${{ material: "C", mano_obra: "D", equipo: "E" }[rule.base]}${totalsRow}`;
    formula(budget, br, 8, baseRef, base);
    formula(budget, br, 9, `H${br}*G${br}/100`, amount);
    generalRefs[rule.id] = br++;
  });
  merged(budget, br, 1, 8, "PRECIO TOTAL DE VENTA", GREEN);
  formula(
    budget,
    br,
    9,
    [`I${budgetBase}`, ...Object.values(generalRefs).map((r) => `I${r}`)].join(
      "+",
    ),
    detailRows,
  );
  budget.getCell(br, 9).font = { bold: true, size: 13 };
  let nr = 6;
  const summary = [
    ["Presupuesto", ctx.budgetName],
    ["Moneda", v.currency],
    ["Precio de venta", calculated.total.toNumber()],
    ["Utilidad estimada", calculated.explicitProfit.toNumber()],
    ["Margen sobre ventas (%)", calculated.margin.toNumber()],
    ["Mayoración y redondeo", calculated.adjustment.toNumber()],
    [
      "Alcance",
      "Costos estimados; no incluye control de gastos reales ni cronograma.",
    ],
  ];
  summary.forEach(([label, value]) => {
    merged(notes, nr, 1, 5, String(label));
    notes.mergeCells(nr, 6, nr, 9);
    notes.getCell(nr, 6).value = value;
    notes.getRow(nr++).height = 30;
  });
  if (v.fx_history?.length) {
    merged(notes, nr++, 1, 9, "COTIZACIONES APLICADAS", LIGHT);
    for (const audit of v.fx_history) {
      merged(
        notes,
        nr++,
        1,
        9,
        `${audit.from} → ${audit.to} · 1 ${audit.from} = ${audit.factor} ${audit.to}`,
      );
      merged(
        notes,
        nr++,
        1,
        9,
        `Referencia: ${audit.rate_date} · ${audit.source}`,
      );
    }
  }
  [budget, breakdown, apu, notes].forEach((s) => {
    s.eachRow((r) =>
      r.eachCell((c) => {
        c.font = { name: "Arial", size: 10, ...c.font };
        c.alignment = { vertical: "middle", ...c.alignment };
      }),
    );
  });
  return book;
}
export async function exportBudget(v: Version, ctx: ExportContext) {
  const workbook = createBudgetWorkbook(v, ctx);
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(buffer as ArrayBuffer)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  const name =
    ctx.projectName
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
      .trim()
      .slice(0, 100) || "Proyecto";
  a.download = `${name} - Presupuesto v${v.number}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
