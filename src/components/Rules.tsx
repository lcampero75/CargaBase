import type { Rule } from "../types";
export function Rules({
  value,
  onChange,
  disabled = false,
}: {
  value: Rule[];
  onChange: (v: Rule[]) => void;
  disabled?: boolean;
}) {
  const patch = (id: string, p: Partial<Rule>) =>
    onChange(value.map((r) => (r.id === id ? { ...r, ...p } : r)));
  return (
    <fieldset disabled={disabled}>
      <legend>Porcentajes y bases de cálculo · en orden</legend>
      {value.map((r) => (
        <div className="rule" key={r.id}>
          <input
            aria-label="Concepto"
            required
            placeholder="Concepto"
            value={r.name}
            onChange={(e) => patch(r.id, { name: e.target.value })}
          />
          <input
            aria-label="Porcentaje"
            type="number"
            min="0"
            step="any"
            value={r.percentage}
            onChange={(e) =>
              patch(r.id, { percentage: Number(e.target.value) })
            }
          />
          <select
            aria-label="Base de cálculo"
            value={r.base}
            onChange={(e) =>
              patch(r.id, { base: e.target.value as Rule["base"] })
            }
          >
            {[
              "material",
              "mano_obra",
              "equipo",
              "directo",
              "acumulado",
              "seleccion",
            ].map((b) => (
              <option key={b} value={b}>
                {b === "seleccion"
                  ? "Componentes elegidos"
                  : b === "acumulado"
                    ? "Subtotal acumulado"
                    : b === "directo"
                      ? "Base del cálculo"
                      : b}
              </option>
            ))}
          </select>
          <select
            aria-label="Tipo de concepto"
            value={r.kind}
            onChange={(e) =>
              patch(r.id, { kind: e.target.value as Rule["kind"] })
            }
          >
            <option value="costo">Costo indirecto</option>
            <option value="utilidad">Utilidad</option>
            <option value="impuesto">Impuesto</option>
          </select>
          {r.base === "seleccion" && (
            <label>
              Componentes de la base
              <select
                multiple
                value={[
                  ...(r.basis?.categories || []),
                  ...(r.basis?.rule_ids || []),
                ]}
                onChange={(e) => {
                  const keys = Array.from(
                    e.target.selectedOptions,
                    (o) => o.value,
                  );
                  patch(r.id, {
                    basis: {
                      categories: keys.filter((k) =>
                        ["material", "mano_obra", "equipo"].includes(k),
                      ) as NonNullable<Rule["basis"]>["categories"],
                      rule_ids: keys.filter(
                        (k) => !["material", "mano_obra", "equipo"].includes(k),
                      ),
                    },
                  });
                }}
              >
                {["material", "mano_obra", "equipo"].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
                {value.slice(0, value.indexOf(r)).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="danger"
            onClick={() => onChange(value.filter((x) => x.id !== r.id))}
          >
            Quitar
          </button>
        </div>
      ))}
      <button
        className="secondary"
        type="button"
        onClick={() =>
          onChange([
            ...value,
            {
              id: crypto.randomUUID(),
              name: "",
              percentage: 0,
              base: "directo",
              kind: "costo",
            },
          ])
        }
      >
        Añadir concepto
      </button>
      <small>
        APU: base = costo directo. Presupuesto: base = suma de partidas con
        ajustes. Acumulado incluye los conceptos anteriores. Sin tasas fiscales
        obligatorias.
      </small>
    </fieldset>
  );
}
