import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { Lines } from "../components/Lines";
import { Rules } from "../components/Rules";
import { UnitSelect } from "../components/Selects";
import { CurrencySwitch } from "../components/CurrencySwitch";
import { convertLines } from "../lib/currency";
import { readRows } from "../lib/readRows";
import type { Activity } from "../types";
export function Library() {
  const [rows, setRows] = useState<Activity[]>([]),
    [message, setMessage] = useState(""),
    [query, setQuery] = useState("");
  useEffect(() => {
    readRows<Activity>("activities", "description")
      .then(setRows)
      .catch((e) => setMessage((e as Error).message));
  }, []);
  return (
    <>
      <Heading
        title="Biblioteca de actividades"
        subtitle="Una base común, más tu experiencia de obra."
      />
      <Link className="button" to="/apu/nueva">
        Crear actividad
      </Link>{" "}
      <Link className="button secondary" to="/importar">
        Importar base de datos
      </Link>
      <Notice message={message} />
      <input
        aria-label="Buscar actividades"
        placeholder="Buscar actividad…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="cards">
        {rows
          .filter((r) =>
            (r.description + " " + r.code)
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map((r) => (
            <Link className="card" key={r.id} to={"/apu/" + r.id}>
              <small>
                {r.code} · {r.owner_id ? "Personal" : "Estándar"}
              </small>
              <h3>{r.description}</h3>
              <p>
                {r.unit} · {r.lines.length} recursos
              </p>
            </Link>
          ))}
      </div>
      {!rows.length && (
        <p>
          Tu biblioteca está vacía. Creá una actividad o importá una base de
          datos.
        </p>
      )}
    </>
  );
}
export function ActivityEditor() {
  const { id } = useParams(),
    { profile } = useAuth(),
    nav = useNavigate();
  const [form, setForm] = useState<Activity>({
      id: crypto.randomUUID(),
      owner_id: profile!.id,
      code: "",
      description: "",
      unit: "",
      lines: [],
      rules: [],
    }),
    [message, setMessage] = useState(""),
    [loading, setLoading] = useState(id !== "nueva"),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (id !== "nueva")
      supabase
        .from("activities")
        .select("*")
        .eq("id", id)
        .single()
        .then(({ data, error }) => {
          if (data) setForm(data);
          setMessage(error?.message || "");
          setLoading(false);
        });
  }, [id]);
  const writable = form.owner_id === profile!.id || profile?.role === "admin";
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = { ...form };
    const { error, data } = await supabase
      .from("activities")
      .upsert(payload)
      .select("*")
      .single();
    if (data) setForm(data);
    setMessage(error?.message || "Actividad guardada.");
    if (!error) nav("/apu/" + form.id, { replace: true });
    setBusy(false);
  }
  if (loading) return <p>Cargando…</p>;
  return (
    <>
      <Heading
        title={
          id === "nueva" ? "Nueva actividad" : "Análisis de precio unitario"
        }
      />
      <Notice message={message} />
      <form className="card" onSubmit={save}>
        <fieldset disabled={!writable || busy}>
          <small>
            {form.code
              ? `Referencia automática: ${form.code}`
              : "La referencia se genera automáticamente al guardar."}
          </small>
          <div className="grid">
            <label>
              Descripción
              <input
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label>
              Unidad
              <UnitSelect
                value={form.unit}
                onChange={(unit) => setForm({ ...form, unit })}
              />
            </label>
          </div>
          {profile?.role === "admin" && (
            <label className="check">
              <input
                type="checkbox"
                checked={form.owner_id === null}
                onChange={(e) =>
                  setForm({
                    ...form,
                    owner_id: e.target.checked ? null : profile.id,
                  })
                }
              />
              Actividad estándar
            </label>
          )}
          <Lines
            value={form.lines}
            onChange={(lines) => setForm({ ...form, lines })}
          />
          {!!form.lines.length && (
            <CurrencySwitch
              current={form.lines[0].currency}
              sources={form.lines.map((l) => l.currency)}
              onApply={(target, rates) =>
                setForm({
                  ...form,
                  lines: convertLines(form.lines, target, rates),
                })
              }
            />
          )}
          <Rules
            value={form.rules}
            onChange={(rules) => setForm({ ...form, rules })}
          />
          <button>Guardar actividad</button>
        </fieldset>
      </form>
      {id !== "nueva" && (
        <button
          className="secondary"
          onClick={() => {
            setForm({
              ...form,
              id: crypto.randomUUID(),
              owner_id: profile!.id,
              code: "",
            });
            nav("/apu/nueva");
          }}
        >
          Crear copia personal
        </button>
      )}
    </>
  );
}
