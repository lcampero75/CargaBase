import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { CurrencySelect, UnitSelect } from "../components/Selects";
import { CurrencySwitch } from "../components/CurrencySwitch";
import { convertPrice } from "../lib/currency";
import { money } from "../lib/calculate";
import { readRows } from "../lib/readRows";
import type { Resource } from "../types";
export function Resources() {
  const { profile } = useAuth();
  const blank = () => ({
    description: "",
    unit: "pza",
    category: "material" as Resource["category"],
    price: 0,
    currency: profile?.preferred_currency || "BOB",
    standard: false,
  });
  const [rows, setRows] = useState<Resource[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [query, setQuery] = useState("");
  const [edit, setEdit] = useState<Resource | null>(null),
    [form, setForm] = useState(blank);
  async function load() {
    try {
      setRows(await readRows<Resource>("resources", "description"));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { standard } = form;
      const payload = {
        description: form.description,
        unit: form.unit,
        category: form.category,
        price: form.price,
        currency: form.currency,
        owner_id: standard ? null : profile!.id,
      };
      const result = edit
        ? await supabase.from("resources").update(payload).eq("id", edit.id)
        : await supabase.from("resources").insert(payload);
      if (result.error) throw result.error;
      setMessage(
        "Insumo guardado. Los presupuestos conservan sus precios históricos; usá «Traer precios actuales» si querés actualizarlos.",
      );
      setEdit(null);
      setForm(blank());
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        title="Insumos"
        subtitle="El lugar donde registrás unidades y precios de materiales, mano de obra y equipos."
      />
      <Notice message={message} />
      <form className="card" onSubmit={save}>
        <h2>{edit ? "Editar insumo" : "Nuevo insumo"}</h2>
        <small>
          {edit
            ? `Referencia automática: ${edit.code}`
            : "La referencia del insumo se genera automáticamente al guardar."}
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
            Precio por {form.unit}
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
          {!edit && form.price === 0 ? (
            <label>
              Moneda inicial
              <CurrencySelect
                value={form.currency}
                onChange={(currency) => setForm({ ...form, currency })}
              />
            </label>
          ) : (
            <label>
              Moneda del precio
              <input readOnly value={form.currency} />
            </label>
          )}
        </div>
        {(edit || form.price > 0) && (
          <CurrencySwitch
            current={form.currency}
            onApply={(currency, rates) => {
              setForm({
                ...form,
                currency,
                price: convertPrice(form.price, form.currency, currency, rates),
              });
              setMessage(
                "Conversión preparada. Guardá el insumo para confirmarla.",
              );
            }}
          />
        )}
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
              setForm(blank());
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
                    setForm({ ...r, standard: false });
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
