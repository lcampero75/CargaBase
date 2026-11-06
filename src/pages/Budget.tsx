import { CatalogPicker } from "../components/CatalogPicker";
import { CostBreakdown } from "../components/CostBreakdown";
import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useBlocker,
} from "react-router-dom";
import { supabase } from "../lib/supabase";
import { calculateBudget, money, validCurrency } from "../lib/calculate";
import { exportBudget } from "../lib/excel";
import { Heading, Notice } from "../components/UI";
import { Lines } from "../components/Lines";
import { CurrencySwitch } from "../components/CurrencySwitch";
import { UnitSelect } from "../components/Selects";
import { convertVersion, linesInCurrency } from "../lib/currency";
import { Rules } from "../components/Rules";
import { readRows } from "../lib/readRows";
import type { Activity, Item, Version } from "../types";
export function Budget() {
  const { id } = useParams(),
    nav = useNavigate(),
    analysis = useLocation().pathname.endsWith("/analisis");
  const [v, setV] = useState<Version | null>(null),
    [activities, setActivities] = useState<Activity[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false);
  const [context, setContext] = useState<{
    projectName: string;
    budgetName: string;
    location: string;
    client: string;
  } | null>(null);
  const [simple, setSimple] = useState(() => window.matchMedia("(max-width: 760px)").matches);
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state === "blocked") {
      if (
        window.confirm("Hay cambios sin guardar. ¿Deseás salir y descartarlos?")
      )
        blocker.proceed();
      else blocker.reset();
    }
  }, [blocker]);
  useEffect(() => {
    setV(null);
    setContext(null);
    setDirty(false);
    supabase
      .from("budget_versions")
      .select("*")
      .eq("id", id)
      .single()
      .then(async ({ data, error }) => {
        setV(data);
        setMessage(error?.message || "");
        if (data) {
          const b = await supabase
            .from("budgets")
            .select("name,project_id")
            .eq("id", data.budget_id)
            .single();
          if (b.error) {
            setMessage(b.error.message);
            return;
          }
          const p = await supabase
            .from("projects")
            .select("name,location,client")
            .eq("id", b.data.project_id)
            .single();
          if (p.error) {
            setMessage(p.error.message);
            return;
          }
          setContext({
            projectName: p.data.name,
            budgetName: b.data.name,
            location: p.data.location,
            client: p.data.client,
          });
        }
      });
    readRows<Activity>("activities", "description")
      .then(setActivities)
      .catch((e) => setMessage((e as Error).message));
  }, [id]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  if (!v)
    return (
      <>
        <p>Cargando presupuesto…</p>
        <Notice message={message} />
      </>
    );
  const locked = v.status !== "borrador";
  const patch = (p: Partial<Version>) => {
    setV({ ...v, ...p });
    setDirty(true);
  };
  const patchItem = (index: number, p: Partial<Item>) =>
    patch({ items: v.items.map((x, i) => (i === index ? { ...x, ...p } : x)) });
  let result: ReturnType<typeof calculateBudget> | null = null,
    calcError = "";
  try {
    result = calculateBudget(v);
  } catch (e) {
    calcError = (e as Error).message;
  }
  async function save(status: Version["status"] = v!.status) {
    if (!result || !validCurrency(v!.currency)) {
      setMessage(calcError || "Revisá la moneda.");
      return;
    }
    if (
      status !== "borrador" &&
      !window.confirm("La versión quedará bloqueada. ¿Continuar?")
    )
      return;
    setBusy(true);
    const { id: versionId, budget_id, number, ...fields } = v!;
    const { data, error } = await supabase
      .from("budget_versions")
      .update({ ...fields, status })
      .eq("id", versionId)
      .select("*")
      .single();
    setMessage(error?.message || "Versión guardada.");
    if (data) {
      setV(data);
      setDirty(false);
    }
    setBusy(false);
  }
  async function copy() {
    setBusy(true);
    const { data, error } = await supabase.rpc("copy_budget_version", {
      p_version: v!.id,
    });
    if (error) setMessage(error.message);
    else nav("/presupuestos/" + data);
    setBusy(false);
  }
  async function addActivity(activityId: string) {
    if (!v || v.status !== "borrador" || busy) return;
    const activity = activities.find(entry => entry.id === activityId);
    if (!activity) return;
    const current = v;
    setBusy(true);
    setMessage("");
    try {
      const converted = await linesInCurrency(activity.lines, current.currency);
      patch({items: [...current.items, {
        id: crypto.randomUUID(), activity_id: activity.id,
        description: activity.description, unit: activity.unit, quantity: 1,
        lines: converted, rules: structuredClone(activity.rules),
      }]});
      setMessage(`Actividad agregada: ${activity.code}. Indicá su cantidad y guardá el borrador.`);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        title={`${context?.projectName || "Presupuesto"} · versión ${v.number}`}
        subtitle={`${v.status} · ${dirty ? "Cambios sin guardar" : "Datos guardados"}`}
      />
      <div className="toolbar">
        <Link to={"/presupuestos/" + v.id}>Editar</Link>
        <Link to={"/presupuestos/" + v.id + "/analisis"}>Análisis</Link>
        <button
          className="secondary"
          disabled={!result || !context}
          onClick={async () => {
            try {
              await exportBudget(v, context!);
            } catch (e) {
              setMessage((e as Error).message);
            }
          }}
        >
          Exportar Excel {dirty ? "(incluye cambios actuales)" : ""}
        </button>
        {locked && (
          <button disabled={busy} onClick={() => void copy()}>
            Crear nueva versión
          </button>
        )}
      </div>
      <Notice message={message || calcError} />
      {!!v.fx_history?.length && (
        <small>
          Última conversión: {v.fx_history.at(-1)!.from} →{" "}
          {v.fx_history.at(-1)!.to}, factor {v.fx_history.at(-1)!.factor},
          referencia del{" "}
          {new Date(v.fx_history.at(-1)!.rate_date).toLocaleString("es-BO")} ·{" "}
          {v.fx_history.at(-1)!.source}.
        </small>
      )}
      {result && (
        <div className="metrics">
          <article>
            <small>Precio de venta · {v.currency}</small>
            <strong>{money(result.total, v.currency)}</strong>
          </article>
          <article>
            <small>
              Utilidad presupuestada · {result.margin.toFixed(2)}% de venta
            </small>
            <strong>{money(result.explicitProfit, v.currency)}</strong>
          </article>
          <article>
            <small>Mayoración y redondeo (separados de utilidad)</small>
            <strong>{money(result.adjustment, v.currency)}</strong>
          </article>
        </div>
      )}
      {!analysis && <div className="budget-view-switch" role="group" aria-label="Vista del presupuesto">
        <button type="button" className={simple ? "" : "secondary"} aria-pressed={simple} onClick={() => setSimple(true)}>Vista simple</button>
        <button type="button" className={simple ? "secondary" : ""} aria-pressed={!simple} onClick={() => setSimple(false)}>Vista técnica</button>
      </div>}
      {analysis ? (
        <>
          {result && <CostBreakdown version={v} calculated={result} />}
          <section className="card">
            <h2>Recursos para ejecutar la obra</h2>
            <p>
              Plazo previsto: {v.duration_days} días calendario. Estos consumos
              no establecen por sí solos la duración de obra.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Recurso</th>
                    <th>Unidad</th>
                    <th>Cantidad total</th>
                    <th>Costo</th>
                  </tr>
                </thead>
                <tbody>
                  {v.items.flatMap((i) =>
                    i.lines.map((l, j) => (
                      <tr key={i.id + j}>
                        <td>
                          {l.description}
                          <small>{i.description}</small>
                        </td>
                        <td>{l.unit}</td>
                        <td>{l.quantity * i.quantity}</td>
                        <td>
                          {money(l.quantity * i.quantity * l.price, l.currency)}
                        </td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
            <p>
              Los costos son estimados. No se registran gastos reales ni se
              calcula un cronograma de tareas simultáneas.
            </p>
          </section>
        </>
      ) : (
        <>
          <fieldset disabled={locked || busy}>
            <details className="budget-options" open={!simple}>
            <summary>Moneda, plazo y ajustes del presupuesto</summary>
            <section className="card">
              <div className="grid">
                <label>
                  Moneda del presupuesto
                  <input readOnly value={v.currency} />
                </label>
                <label>
                  Plazo (días calendario)
                  <input
                    type="number"
                    min="1"
                    value={v.duration_days}
                    onChange={(e) =>
                      patch({ duration_days: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Mayoración adicional (%)
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={v.markup}
                    onChange={(e) => patch({ markup: Number(e.target.value) })}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={v.round_step > 0}
                    onChange={(e) =>
                      patch({ round_step: e.target.checked ? 1 : 0 })
                    }
                  />
                  ¿Deseás redondear los precios?
                </label>
                {v.round_step > 0 && (
                  <label>
                    Al siguiente múltiplo de
                    <input
                      type="number"
                      min="0.000001"
                      step="any"
                      value={v.round_step}
                      onChange={(e) =>
                        patch({ round_step: Number(e.target.value) })
                      }
                    />
                  </label>
                )}
              </div>
              <small>
                La mayoración se aplica a cada precio unitario y después se
                redondea hacia arriba al múltiplo elegido. La conversión de
                moneda transforma los precios y el múltiplo de redondeo;
                conserva cantidades y porcentajes.
              </small>
            </section>
            <CurrencySwitch
              current={v.currency}
              sources={v.items.flatMap((i) => i.lines.map((l) => l.currency))}
              onApply={(target, rates) => {
                patch(convertVersion(v, target, rates));
                setMessage(
                  "Importes convertidos. Guardá el borrador para conservar la moneda y la cotización aplicada.",
                );
              }}
            />
            </details>
            {!locked && <CatalogPicker
              rows={activities} label="Agregar actividades al presupuesto" noun="actividades"
              disabled={busy} onSelect={addActivity}
            />}
            {v.items.map((i, index) => (
              <section className="card" key={i.id}>
                <div className="grid">
                  <label>
                    Actividad
                    <input
                      required
                      value={i.description}
                      onChange={(e) =>
                        patchItem(index, { description: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Unidad
                    <UnitSelect
                      value={i.unit}
                      onChange={(unit) => patchItem(index, { unit })}
                    />
                  </label>
                  <label>
                    Cantidad de obra
                    <input
                      type="number"
                      min="0.000001"
                      step="any"
                      value={i.quantity}
                      onChange={(e) =>
                        patchItem(index, { quantity: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
                {result && (
                  <p>
                    Unitario:{" "}
                    <b>{money(result.rows[index].unit, v.currency)}</b> ·
                    Parcial:{" "}
                    <b>{money(result.rows[index].subtotal, v.currency)}</b>
                  </p>
                )}
                <details>
                  <summary>
                    Editar composición del APU para este presupuesto
                  </summary>
                  <Lines
                    value={i.lines}
                    currency={v.currency}
                    scope="budget"
                    onChange={(lines) => patchItem(index, { lines })}
                  />
                  <Rules
                    value={i.rules}
                    onChange={(rules) => patchItem(index, { rules })}
                  />
                </details>
                <button
                  className="danger"
                  onClick={() =>
                    patch({ items: v.items.filter((_, j) => j !== index) })
                  }
                >
                  Quitar actividad
                </button>
              </section>
            ))}
            <details className="budget-options" open={!simple}>
              <summary>Gastos y porcentajes generales</summary>
              <Rules scope="budget" value={v.rules} onChange={(rules) => patch({ rules })} />
              <p>Los conceptos generales se suman a los de cada APU: evitá duplicar impuestos, indirectos o utilidad.</p>
            </details>
          </fieldset>
          {!locked && (
            <div className="toolbar">
              <button disabled={busy || !result} onClick={() => void save()}>
                Guardar borrador
              </button>
              <button
                className="secondary"
                disabled={busy || !result || !v.items.length}
                onClick={() => void save("aprobado")}
              >
                Guardar y aprobar
              </button>
            </div>
          )}
          {v.status === "aprobado" && (
            <button
              disabled={busy || dirty}
              onClick={() => void save("cerrado")}
            >
              Cerrar versión aprobada
            </button>
          )}
        </>
      )}
    </>
  );
}

