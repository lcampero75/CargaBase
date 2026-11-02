import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { readDatabase, type ImportPreview } from "../lib/importDatabase";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { CurrencySwitch } from "../components/CurrencySwitch";
import { convertLines, convertPrice } from "../lib/currency";
import { Heading, Notice } from "../components/UI";

export function ImportPage() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);

  async function save() {
    if (!preview || !accepted || !selected.length) return;
    setBusy(true);
    setMessage("");
    try {
      const activities = preview.activities.filter((a) =>
        selected.includes(a.id),
      );
      const used = new Set(
        activities.flatMap((a) => a.lines.map((l) => l.resource_id)),
      );
      const resources = preview.resources.filter((r) => used.has(r.id));
      const { error } = await supabase.rpc("import_library", {
        p_payload: {
          source_file: preview.sourceFile,
          source_hash: preview.sourceHash,
          resources,
          activities,
        },
      });
      if (error) throw error;
      setCompleted(true);
      setMessage(
        `${activities.length} actividades y sus recursos incorporados a tu biblioteca privada. No se creó ningún presupuesto.`,
      );
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function downloadIssues() {
    if (!preview) return;
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              archivo: preview.sourceFile,
              actividades_detectadas: preview.totalActivities,
              pendientes: preview.issues,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "incidencias-importacion.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <Heading
        title="Importar base de datos"
        subtitle="Incorporá actividades y sus recursos a tu biblioteca personal. Revisá y seleccioná antes de guardar."
      />
      <Notice message={message} />
      <section className="card">
        <label>
          Libro Excel (.xlsm / .xlsx)
          <input
            disabled={busy}
            type="file"
            accept=".xlsm,.xlsx"
            onChange={async (e) => {
              setPreview(null);
              setSelected([]);
              setAccepted(false);
              setMessage("");
              setCompleted(false);
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 10 * 1024 * 1024) {
                setMessage("Máximo 10 MB.");
                return;
              }
              setBusy(true);
              try {
                const result = await readDatabase(file, profile!.id);
                setPreview(result);
                setSelected(result.activities.map((a) => a.id));
              } catch (error) {
                setMessage((error as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <p>
          Formato compatible: hojas APU y PRECIOS, con bloques de análisis como
          los de tus libros. La cantidad de actividades es variable. El archivo
          original no se modifica ni se almacena; no se ejecutan macros.
        </p>
        {busy && <p role="status">Procesando…</p>}
      </section>
      {preview && (
        <>
          <section className="card">
            <h2>
              {preview.totalActivities} detectadas · {preview.activities.length}{" "}
              listas para revisar · {preview.issues.length} pendientes ·{" "}
              {preview.currency}
            </h2>
            <p>
              Moneda del archivo: {preview.currency}. Tu moneda de trabajo es{" "}
              {profile?.preferred_currency}. Podés convertir la vista previa
              antes de importar.
            </p>
            <CurrencySwitch
              current={preview.currency}
              disabled={completed || busy}
              onApply={(target, rates) => {
                setPreview({
                  ...preview,
                  currency: target,
                  resources: preview.resources.map((r) => ({
                    ...r,
                    price: convertPrice(r.price, r.currency, target, rates),
                    currency: target,
                  })),
                  activities: preview.activities.map((a) => ({
                    ...a,
                    lines: convertLines(a.lines, target, rates),
                  })),
                  report: preview.report.map((r) => ({
                    ...r,
                    original: convertPrice(
                      r.original,
                      preview.currency,
                      target,
                      rates,
                    ),
                    calculated: convertPrice(
                      r.calculated,
                      preview.currency,
                      target,
                      rates,
                    ),
                    difference:
                      convertPrice(
                        Math.abs(r.difference),
                        preview.currency,
                        target,
                        rates,
                      ) * Math.sign(r.difference),
                  })),
                  warnings: [
                    ...preview.warnings,
                    `Vista previa convertida de ${preview.currency} a ${target}. Referencia ${rates.date}: ${rates.source}. Los valores de Excel en la tabla también se expresan en ${target}.`,
                  ],
                });
                setAccepted(false);
              }}
            />
            {preview.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            {preview.issues.length > 0 && (
              <>
                <h3>Actividades pendientes de corrección</h3>
                <p>
                  Estas actividades no se importarán. Corregí las celdas
                  señaladas en una copia del Excel y guardá sus fórmulas
                  recalculadas. No reemplazamos los errores por precios cero.
                </p>
                <button className="secondary" onClick={downloadIssues}>
                  Descargar incidencias
                </button>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Actividad</th>
                        <th>Bloque APU</th>
                        <th>Problema</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.issues.map((x) => (
                        <tr key={x.row}>
                          <td>{x.name}</td>
                          <td>Fila {x.row}</td>
                          <td>{x.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
          {preview.activities.length > 0 && (
            <section className="card">
              <h2>Elegí qué incorporar a tu biblioteca</h2>
              <fieldset disabled={busy || completed}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={selected.length === preview.activities.length}
                    onChange={(e) => {
                      setSelected(
                        e.target.checked
                          ? preview.activities.map((a) => a.id)
                          : [],
                      );
                      setAccepted(false);
                    }}
                  />
                  Seleccionar todas las actividades válidas
                </label>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Importar</th>
                        <th>Actividad</th>
                        <th>Excel unitario</th>
                        <th>Motor sin redondeo</th>
                        <th>Diferencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.report.map((r, i) => {
                        const activity = preview.activities[i];
                        return (
                          <tr key={activity.id}>
                            <td>
                              <input
                                aria-label={`Importar ${r.name}`}
                                type="checkbox"
                                checked={selected.includes(activity.id)}
                                onChange={(e) => {
                                  setSelected(
                                    e.target.checked
                                      ? [...selected, activity.id]
                                      : selected.filter(
                                          (id) => id !== activity.id,
                                        ),
                                  );
                                  setAccepted(false);
                                }}
                              />
                            </td>
                            <td>{r.name}</td>
                            <td>{r.original.toFixed(4)}</td>
                            <td>{r.calculated.toFixed(4)}</td>
                            <td>{r.difference.toFixed(4)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                  />
                  Revisé las diferencias y las actividades pendientes. Deseo
                  importar las {selected.length} seleccionadas como datos
                  privados.
                </label>
                <button
                  disabled={!accepted || !selected.length}
                  onClick={() => void save()}
                >
                  Importar {selected.length} actividades a mi biblioteca
                </button>
              </fieldset>
              <p>
                La importación seleccionada se guarda completa o se revierte
                completa. Volver a importar las mismas actividades del mismo
                archivo se rechaza para conservar tus ediciones.
              </p>
              {completed && (
                <button onClick={() => nav("/biblioteca")}>
                  Ver mi biblioteca
                </button>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
