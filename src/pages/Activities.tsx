import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { Lines } from "../components/Lines";
import { Rules } from "../components/Rules";
import type { Activity } from "../types";
export function Library() {
  const [rows, setRows] = useState<Activity[]>([]),
    [message, setMessage] = useState(""),
    [query, setQuery] = useState("");
  useEffect(() => {
    supabase
      .from("activities")
      .select("*")
      .order("description")
      .then(({ data, error }) => {
        setRows(data || []);
        setMessage(error?.message || "");
      });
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
        Importar San Matías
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
          Tu biblioteca está vacía. Creá una actividad o importá el libro de San
          Matías.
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
    const { error } = await supabase.from("activities").upsert(form);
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
          <div className="grid">
            <label>
              Código
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </label>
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
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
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
              code: form.code + "-COPIA",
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
