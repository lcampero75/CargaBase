import ExcelJS from "exceljs";
import { calculateBudget } from "./calculate";
import type { Version } from "../types";
export async function exportBudget(v: Version) {
  const c = calculateBudget(v),
    book = new ExcelJS.Workbook();
  const sheet = (name: string, records: Record<string, unknown>[]) => {
    const s = book.addWorksheet(name);
    if (records.length) {
      s.columns = Object.keys(records[0]).map((key) => ({
        header: key,
        key,
        width: 24,
      }));
      s.addRows(records);
    }
    s.getRow(1).font = { bold: true };
  };
  const summary = v.items.map((i, index) => ({
    Actividad: i.description,
    Unidad: i.unit,
    Cantidad: i.quantity,
    Moneda: v.currency,
    "Precio unitario": c.rows[index].unit.toNumber(),
    Parcial: c.rows[index].subtotal.toNumber(),
  }));
  const breakdown = v.items.map((i, index) => {
    const r = c.rows[index];
    return {
      Actividad: i.description,
      Cantidad: i.quantity,
      "Materiales unitarios": r.material.toNumber(),
      "Mano de obra unitaria": r.mano_obra.toNumber(),
      "Equipos unitarios": r.equipo.toNumber(),
      "Indirectos unitarios": r.total
        .sub(r.directo)
        .sub(r.profit.div(i.quantity || 1))
        .sub(r.taxes.div(i.quantity || 1))
        .toNumber(),
      "Utilidad partida": r.profit.toNumber(),
      "Impuestos partida": r.taxes.toNumber(),
      "Mayoración y redondeo unitarios": r.adjustment.toNumber(),
    };
  });
  sheet("PRESUPUESTO", summary);
  sheet("DESGLOSE", breakdown);
  sheet("RESUMEN", [
    {
      Moneda: v.currency,
      Estado: v.status,
      Version: v.number,
      Plazo_dias: v.duration_days,
      Mayoracion_porcentaje: v.markup,
      Redondeo_multiplo: v.round_step,
      Total: c.total.toNumber(),
      Utilidad_explicita: c.explicitProfit.toNumber(),
      Ajustes: c.adjustment.toNumber(),
      Margen_porcentaje: c.margin.toNumber(),
    },
  ]);
  sheet(
    "REGLAS GENERALES",
    v.rules.map((r, index) => ({
      Orden: index + 1,
      Concepto: r.name,
      Porcentaje: r.percentage,
      Base: r.base,
      Tipo: r.kind,
      Componentes: JSON.stringify(r.basis || {}),
    })),
  );
  v.items.forEach((item, index) => {
    const data: ExcelJS.CellValue[][] = [
      [item.description, item.unit, "Cantidad obra", item.quantity],
      [
        "Recurso",
        "Categoría",
        "Unidad",
        "Consumo unitario",
        "Precio",
        "Moneda",
        "Observaciones",
      ],
      ...item.lines.map((l) => [
        l.description,
        l.category,
        l.unit,
        l.quantity,
        l.price,
        l.currency,
        l.notes,
      ]),
      [],
      ["Concepto", "Porcentaje", "Base", "Tipo"],
      ...item.rules.map((r) => [
        r.name,
        r.percentage,
        r.base,
        r.kind,
        JSON.stringify(r.basis || {}),
      ]),
    ];
    book.addWorksheet(`APU ${index + 1}`).addRows(data);
  });
  const buffer = await book.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(buffer as ArrayBuffer)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `CargaBase-v${v.number}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
