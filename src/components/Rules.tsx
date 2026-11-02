import type { Rule } from "../types";
const categories = {
  material: "Materiales",
  mano_obra: "Mano de obra",
  equipo: "Equipos",
};
export function Rules({
  value,
  onChange,
  disabled = false,
  scope = "activity",
}: {
  value: Rule[];
  onChange: (v: Rule[]) => void;
  disabled?: boolean;
  scope?: "activity" | "budget";
}) {
  const labels: Record<Rule["base"], string> = {
    ...categories,
    directo:
      scope === "activity"
        ? "Costo directo: materiales + mano de obra + equipos"
        : "Suma de partidas con sus ajustes",
    acumulado: "Subtotal incluyendo los porcentajes anteriores",
    seleccion: "Elegir componentes específicos",
  };
  const patch = (id: string, p: Partial<Rule>) =>
    onChange(value.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const presets = [
    { name: "Cargas sociales", base: "mano_obra", kind: "costo" },
    { name: "Herramientas", base: "mano_obra", kind: "costo" },
    { name: "Gastos generales", base: "directo", kind: "costo" },
    { name: "Utilidad", base: "acumulado", kind: "utilidad" },
    { name: "Impuesto", base: "acumulado", kind: "impuesto" },
  ] as const;
  function remove(id: string) {
    if (value.some((r) => r.basis?.rule_ids.includes(id))) {
      window.alert(
        "Este porcentaje forma parte del cálculo de otro. Quitá primero esa dependencia.",
      );
      return;
    }
    onChange(value.filter((r) => r.id !== id));
  }
  return (
    <fieldset disabled={disabled}>
      <legend>Gastos adicionales, utilidad e impuestos</legend>
      <p>
        Indicá qué porcentaje querés agregar y sobre qué importe. Por ejemplo:
        10% de utilidad sobre el subtotal. Los porcentajes se aplican de arriba
        hacia abajo.
      </p>
      {value.map((r, index) => (
        <section className="line-card" key={r.id}>
          <div className="grid">
            <label>
              Nombre del gasto o porcentaje
              <input
                required
                value={r.name}
                onChange={(e) => patch(r.id, { name: e.target.value })}
              />
            </label>
            <label>
              Porcentaje (%)
              <input
                type="number"
                min="0"
                step="any"
                value={r.percentage}
                onChange={(e) =>
                  patch(r.id, { percentage: Number(e.target.value) })
                }
              />
            </label>
            <label>
              ¿Sobre qué importe se aplica?
              <select
                value={r.base}
                onChange={(e) =>
                  patch(r.id, {
                    base: e.target.value as Rule["base"],
                    ...(e.target.value === "seleccion" && !r.basis
                      ? { basis: { categories: [], rule_ids: [] } }
                      : {}),
                  })
                }
              >
                {Object.entries(labels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cómo se muestra en el desglose
              <select
                value={r.kind}
                onChange={(e) =>
                  patch(r.id, { kind: e.target.value as Rule["kind"] })
                }
              >
                <option value="costo">Gasto / costo</option>
                <option value="utilidad">Utilidad</option>
                <option value="impuesto">Impuesto</option>
              </select>
            </label>
          </div>
          {r.base === "seleccion" && (
            <fieldset>
              <legend>Sumar estos importes para calcular el porcentaje</legend>
              {[
                ...Object.entries(categories),
                ...value.slice(0, index).map((p) => [p.id, p.name]),
              ].map(([key, label]) => {
                const cat = key in categories;
                const checked = cat
                  ? r.basis?.categories.includes(key as keyof typeof categories)
                  : r.basis?.rule_ids.includes(key);
                return (
                  <label className="check" key={key}>
                    <input
                      type="checkbox"
                      checked={Boolean(checked)}
                      onChange={(e) => {
                        const basis = r.basis || {
                          categories: [],
                          rule_ids: [],
                        };
                        const part = cat ? "categories" : "rule_ids";
                        patch(r.id, {
                          basis: {
                            ...basis,
                            [part]: e.target.checked
                              ? [...basis[part], key]
                              : basis[part].filter((k) => k !== key),
                          },
                        });
                      }}
                    />
                    {label}
                  </label>
                );
              })}
            </fieldset>
          )}
          <small>
            {r.percentage}% sobre {labels[r.base].toLowerCase()}.
          </small>
          <button type="button" className="danger" onClick={() => remove(r.id)}>
            Quitar porcentaje
          </button>
        </section>
      ))}
      <label>
        Agregar gasto, utilidad o impuesto
        <select
          value=""
          onChange={(e) => {
            const p = presets[Number(e.target.value)];
            onChange([
              ...value,
              { id: crypto.randomUUID(), ...p, percentage: 0 },
            ]);
          }}
        >
          <option value="" disabled>
            Elegí qué querés agregar…
          </option>
          {presets.map((p, i) => (
            <option key={p.name} value={i}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <small>
        No se aplican tasas fiscales obligatorias. Revisá que un mismo gasto no
        esté agregado en el APU y nuevamente en el presupuesto.
      </small>
    </fieldset>
  );
}
