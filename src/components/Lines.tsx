import { useEffect, useState } from "react";
import { readRows } from "../lib/readRows";
import { normalizeUnit } from "../lib/catalogs";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { linesInCurrency } from "../lib/currency";
import { money } from "../lib/calculate";
import type { Line, Resource } from "../types";
export function Lines({
  value,
  onChange,
  disabled = false,
  currency,
  scope = "activity",
}: {
  value: Line[];
  onChange: (v: Line[]) => void;
  disabled?: boolean;
  currency?: string;
  scope?: "activity" | "budget";
}) {
  const { profile } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    const data = await readRows<Resource>("resources", "description");
    setResources(data);
    return data;
  }
  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, []);
  const target =
    currency || value[0]?.currency || profile?.preferred_currency || "BOB";
  const patch = (index: number, p: Partial<Line>) =>
    onChange(value.map((r, i) => (i === index ? { ...r, ...p } : r)));
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      const latest = await load();
      const updated = value.map((line) => {
        const r = latest.find((r) => r.id === line.resource_id);
        if (!r)
          throw new Error(
            `No se encuentra «${line.description}» en la biblioteca. Se conservó el APU.`,
          );
        if (normalizeUnit(r.unit) !== normalizeUnit(line.unit))
          throw new Error(
            `La unidad de «${line.description}» cambió en Insumos. Quitá y agregá nuevamente ese recurso para revisar su consumo.`,
          );
        return {
          ...line,
          description: r.description,
          unit: r.unit,
          price: r.price,
          currency: r.currency,
        };
      });
      onChange(await linesInCurrency(updated, target));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={disabled || busy}>
      <legend>Recursos por unidad de actividad</legend>
      <p>
        Los precios se editan en <Link to="/insumos">Insumos</Link>. Acá definís
        el consumo y las observaciones.{" "}
        {scope === "budget"
          ? "Este presupuesto conserva su copia de precios hasta que decidas actualizarla."
          : "Actualizar un insumo no modifica presupuestos ya guardados."}
      </p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <select
        aria-label="Añadir insumo"
        value=""
        onChange={async (e) => {
          const r = resources.find((r) => r.id === e.target.value);
          if (!r) return;
          setBusy(true);
          setError("");
          try {
            const [line] = await linesInCurrency(
              [
                {
                  resource_id: r.id,
                  description: r.description,
                  unit: r.unit,
                  category: r.category,
                  price: r.price,
                  currency: r.currency,
                  quantity: 1,
                  notes: "",
                },
              ],
              target,
            );
            onChange([...value, line]);
          } catch (error) {
            setError((error as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <option value="">+ Elegir insumo de la biblioteca</option>
        {resources.map((r) => (
          <option key={r.id} value={r.id}>
            {r.description} · {r.unit} · {r.currency} ·{" "}
            {r.owner_id ? "Personal" : "Estándar"}
          </option>
        ))}
      </select>
      {value.map((r, i) => (
        <section className="line-card" key={i}>
          <strong>{r.description}</strong>
          <small>
            {r.unit} · Precio guardado: {money(r.price, r.currency)} por{" "}
            {r.unit}
          </small>
          <div className="grid">
            <label>
              Consumo por unidad
              <input
                type="number"
                min="0"
                step="any"
                value={r.quantity}
                onChange={(e) => patch(i, { quantity: Number(e.target.value) })}
              />
            </label>
            <label>
              Observaciones
              <input
                value={r.notes}
                onChange={(e) => patch(i, { notes: e.target.value })}
              />
            </label>
          </div>
          <button
            className="danger"
            type="button"
            onClick={() => onChange(value.filter((_, j) => i !== j))}
          >
            Quitar recurso
          </button>
        </section>
      ))}
      {!!value.length && (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (
              window.confirm(
                "¿Actualizar esta composición con los precios actuales de Insumos? No se modificará ningún otro presupuesto.",
              )
            )
              void refresh();
          }}
        >
          Traer precios actuales de Insumos
        </button>
      )}
    </fieldset>
  );
}
