import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Line, Resource } from "../types";
export function Lines({
  value,
  onChange,
  disabled = false,
}: {
  value: Line[];
  onChange: (v: Line[]) => void;
  disabled?: boolean;
}) {
  const [resources, setResources] = useState<Resource[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    supabase
      .from("resources")
      .select("*")
      .order("description")
      .then(({ data, error }) => {
        setResources(data || []);
        setError(error?.message || "");
      });
  }, []);
  const patch = (index: number, p: Partial<Line>) =>
    onChange(value.map((r, i) => (i === index ? { ...r, ...p } : r)));
  return (
    <fieldset disabled={disabled}>
      <legend>Recursos por unidad de actividad</legend>
      {error && <p role="alert">{error}</p>}
      <select
        aria-label="Añadir insumo"
        value=""
        onChange={(e) => {
          const r = resources.find((r) => r.id === e.target.value);
          if (r)
            onChange([
              ...value,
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
            ]);
        }}
      >
        <option value="">+ Elegir insumo de la biblioteca</option>
        {resources.map((r) => (
          <option key={r.id} value={r.id}>
            {r.description} · {r.currency} ·{" "}
            {r.owner_id ? "Personal" : "Estándar"}
          </option>
        ))}
      </select>
      {value.map((r, i) => (
        <div className="line-card" key={i}>
          <strong>
            {r.description}{" "}
            <small>
              {r.category} · {r.unit}
            </small>
          </strong>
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
              Precio por {r.unit}
              <input
                type="number"
                min="0"
                step="any"
                value={r.price}
                onChange={(e) => patch(i, { price: Number(e.target.value) })}
              />
            </label>
            <label>
              Moneda
              <input
                required
                pattern="[A-Z]{3}"
                maxLength={3}
                value={r.currency}
                onChange={(e) =>
                  patch(i, { currency: e.target.value.toUpperCase() })
                }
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
        </div>
      ))}
    </fieldset>
  );
}
