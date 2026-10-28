import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { readSanMatias, type ImportPreview } from "../lib/importSanMatias";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
export function ImportPage() {
  const { profile } = useAuth(),
    nav = useNavigate();
  const [preview, setPreview] = useState<ImportPreview | null>(null),
    [message, setMessage] = useState(""),
    [accepted, setAccepted] = useState(false),
    [busy, setBusy] = useState(false);
  return (
    <>
      <Heading
        title="Importar San Matías"
        subtitle="Vista previa antes de guardar. El archivo original no se modifica ni se almacena."
      />
      <Notice message={message} />
      <section className="card">
        <label>
          Libro .xlsm / .xlsx
          <input
            disabled={busy}
            type="file"
            accept=".xlsm,.xlsx"
            onChange={async (e) => {
              setPreview(null);
              setAccepted(false);
              setMessage("");
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 10 * 1024 * 1024) {
                setMessage("Máximo 10 MB.");
                return;
              }
              setBusy(true);
              try {
                setPreview(await readSanMatias(f, profile!.id));
              } catch (e) {
                setMessage((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {busy && <p>Procesando…</p>}
      </section>
      {preview && (
        <section className="card">
          <h2>
            {preview.activities.length} actividades · {preview.resources.length}{" "}
            insumos · {preview.currency}
          </h2>
          {preview.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Actividad</th>
                  <th>Excel unitario</th>
                  <th>Motor sin redondeo</th>
                  <th>Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {preview.report.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td>{r.original.toFixed(4)}</td>
                    <td>{r.calculated.toFixed(4)}</td>
                    <td>{r.difference.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            Revisé las diferencias. Deseo crear una copia privada con estos
            cálculos.
          </label>
          <button
            disabled={!accepted || busy}
            onClick={async () => {
              setBusy(true);
              const { data, error } = await supabase.rpc("import_san_matias", {
                p_payload: preview,
              });
              if (error) setMessage(error.message);
              else nav("/presupuestos/" + data);
              setBusy(false);
            }}
          >
            Importar biblioteca y presupuesto privado
          </button>
          <p>
            La importación es una sola transacción. Si ya importaste los códigos
            SM, se rechazará el duplicado.
          </p>
        </section>
      )}
    </>
  );
}
