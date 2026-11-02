import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { CurrencySelect } from "../components/Selects";
import { validCurrency } from "../lib/calculate";
import type { Project } from "../types";
export function Projects() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<Project[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    client: "",
    location: "",
    currency: profile?.preferred_currency || "BOB",
    duration_days: 45,
  });
  async function load() {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    setRows(data || []);
    if (error) setMessage(error.message);
  }
  useEffect(() => {
    void load();
  }, []);
  async function create(e: FormEvent) {
    e.preventDefault();
    if (!validCurrency(form.currency)) {
      setMessage("Moneda inválida. Usá un código de tres letras.");
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("projects")
      .insert({ ...form, owner_id: profile!.id });
    setMessage(error?.message || "Proyecto creado.");
    if (!error) {
      setForm({ ...form, name: "", client: "", location: "" });
      await load();
    }
    setBusy(false);
  }
  return (
    <>
      <Heading
        title="Mis proyectos"
        subtitle="Cada obra tiene sus cantidades, precios y versiones."
      />
      <Notice message={message} />
      <form className="card" onSubmit={create}>
        <h2>Nuevo proyecto</h2>
        <div className="grid">
          {(["name", "client", "location"] as const).map((k) => (
            <label key={k}>
              {
                {
                  name: "Nombre de obra",
                  client: "Cliente",
                  location: "Ubicación",
                }[k]
              }
              <input
                required={k === "name"}
                value={form[k]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [k]: e.target.value,
                  })
                }
              />
            </label>
          ))}
          <label>
            Moneda del nuevo proyecto
            <CurrencySelect
              value={form.currency}
              onChange={(currency) => setForm({ ...form, currency })}
            />
          </label>
          <label>
            Plazo previsto (días calendario)
            <input
              required
              type="number"
              min="1"
              value={form.duration_days}
              onChange={(e) =>
                setForm({ ...form, duration_days: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <button disabled={busy}>Crear proyecto</button>
      </form>
      <div className="cards">
        {rows.map((r) => (
          <Link className="card" key={r.id} to={"/proyectos/" + r.id}>
            <small>
              {r.location} · {r.currency}
            </small>
            <h3>{r.name}</h3>
            <p>
              {r.client} · {r.duration_days} días
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
export function ProjectDetail() {
  const { id } = useParams(),
    nav = useNavigate();
  const [project, setProject] = useState<Project | null>(null),
    [budgets, setBudgets] = useState<
      {
        id: string;
        name: string;
        budget_versions: { id: string; number: number; status: string }[];
      }[]
    >([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [name, setName] = useState("Presupuesto inicial");
  useEffect(() => {
    supabase
      .from("projects")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        setProject(data);
        if (error) setMessage(error.message);
      });
    supabase
      .from("budgets")
      .select("id,name,budget_versions(id,number,status)")
      .eq("project_id", id)
      .then(({ data, error }) => {
        setBudgets(data || []);
        if (error) setMessage(error.message);
      });
  }, [id]);
  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("create_budget", {
      p_project: id,
      p_name: name,
    });
    if (error) setMessage(error.message);
    else nav("/presupuestos/" + data);
    setBusy(false);
  }
  return (
    <>
      <Heading
        title={project?.name || "Proyecto"}
        subtitle={
          project
            ? `${project.location} · ${project.currency} · ${project.duration_days} días`
            : ""
        }
      />
      <Notice message={message} />
      <form className="card" onSubmit={create}>
        <label>
          Nombre del presupuesto
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button disabled={busy || !project}>Crear presupuesto</button>
      </form>
      {budgets.map((b) => (
        <section className="card" key={b.id}>
          <h2>{b.name}</h2>
          {b.budget_versions
            .sort((a, b) => b.number - a.number)
            .map((v) => (
              <p key={v.id}>
                <Link to={"/presupuestos/" + v.id}>
                  Versión {v.number} · {v.status}
                </Link>
              </p>
            ))}
        </section>
      ))}
    </>
  );
}
