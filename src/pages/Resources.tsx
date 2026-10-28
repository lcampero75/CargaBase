import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { money, validCurrency } from "../lib/calculate";
import type { Resource } from "../types";
export function Resources() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<Resource[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [query, setQuery] = useState("");
  const blank = {
    code: "",
    description: "",
    unit: "",
    category: "material",
    price: 0,
    currency: "BOB",
    standard: false,
  } as const;
  const [edit, setEdit] = useState<Resource | null>(null),
    [form, setForm] = useState<{
      code: string;
      description: string;
      unit: string;
      category: Resource["category"];
      price: number;
      currency: string;
      standard: boolean;
    }>(blank);
  async function load() {
    const { data, error } = await supabase
      .from("resources")
      .select("*")
      .order("description");
    setRows(data || []);
    if (error) setMessage(error.message);
  }
  useEffect(() => {
    void load();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!validCurrency(form.currency)) {
      setMessage("Usá un código de moneda de tres letras.");
      return;
    }
    setBusy(true);
    const { standard, ...fields } = form;
    const payload = { ...fields, owner_id: standard ? null : profile!.id };
    const { error } = edit
      ? await supabase.from("resources").update(payload).eq("id", edit.id)
      : await supabase.from("resources").insert(payload);
    setMessage(error?.message || "Insumo guardado.");
    if (!error) {
      setEdit(null);
      setForm({ ...blank });
      await load();
    }
    setBusy(false);
  }
  return (
    <>
      <Heading
        title="Insumos"
        subtitle="Precios de referencia. Los presupuestos conservan su propia copia."
      />
      <Notice message={message} />
      <form className="card" onSubmit={save}>
        <h2>{edit ? "Editar insumo" : "Nuevo insumo"}</h2>
        <div className="grid">
          {(["code", "description", "unit", "currency"] as const).map((k) => (
            <label key={k}>
              {
                {
                  code: "Código",
                  description: "Descripción",
                  unit: "Unidad",
                  currency: "Moneda (ISO)",
                }[k]
              }
              <input
                required
                value={form[k]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [k]:
                      k === "currency"
                        ? e.target.value.toUpperCase()
                        : e.target.value,
                  })
                }
              />
            </label>
          ))}
          <label>
            Categoría
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as Resource["category"],
                })
              }
            >
              <option value="material">Material</option>
              <option value="mano_obra">Mano de obra</option>
              <option value="equipo">Equipo</option>
            </select>
          </label>
          <label>
            Precio
            <input
              required
              type="number"
              min="0"
              step="any"
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: Number(e.target.value) })
              }
            />
          </label>
        </div>
        {profile?.role === "admin" && (
          <label className="check">
            <input
              type="checkbox"
              checked={form.standard}
              onChange={(e) => setForm({ ...form, standard: e.target.checked })}
            />
            Publicar en biblioteca estándar
          </label>
        )}
        <button disabled={busy}>Guardar</button>
        {edit && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setEdit(null);
              setForm({ ...blank });
            }}
          >
            Cancelar
          </button>
        )}
      </form>
      <input
        aria-label="Buscar insumos"
        placeholder="Buscar insumo…"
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
            <article className="card" key={r.id}>
              <small>
                {r.code} · {r.owner_id ? "Personal" : "Estándar"}
              </small>
              <h3>{r.description}</h3>
              <p>
                {money(r.price, r.currency)} / {r.unit}
              </p>
              {(r.owner_id === profile?.id || profile?.role === "admin") && (
                <button
                  className="secondary"
                  onClick={() => {
                    setEdit(r);
                    setForm({ ...r, standard: r.owner_id === null });
                    window.scrollTo(0, 0);
                  }}
                >
                  Editar
                </button>
              )}
              {r.owner_id === null && (
                <button
                  className="secondary"
                  onClick={() => {
                    setEdit(null);
                    setForm({ ...r, code: r.code + "-COPIA", standard: false });
                    window.scrollTo(0, 0);
                  }}
                >
                  Copiar a mi biblioteca
                </button>
              )}
            </article>
          ))}
      </div>
    </>
  );
}
