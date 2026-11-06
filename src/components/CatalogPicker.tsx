import { useId, useMemo, useState } from "react";
import { searchCatalog, type CatalogEntry } from "../lib/catalogSearch";

export function CatalogPicker<T extends CatalogEntry>({
  rows, label, noun, onSelect, disabled = false, meta,
}: {
  rows: T[];
  label: string;
  noun: "actividades" | "insumos";
  onSelect: (id: string) => void | Promise<void>;
  disabled?: boolean;
  meta?: (entry: T) => string;
}) {
  const [query, setQuery] = useState(""), [unit, setUnit] = useState(""),
    [origin, setOrigin] = useState(""), [limit, setLimit] = useState(12);
  const titleId = useId();
  const units = useMemo(() => [...new Set(rows.map(row => row.unit))].sort(), [rows]);
  const matches = useMemo(() => searchCatalog(rows, query).filter(row =>
    (!unit || row.unit === unit) &&
    (!origin || (origin === "personal" ? row.owner_id !== null : row.owner_id === null))),
  [rows, query, unit, origin]);
  return (
    <section className="catalog-picker" aria-labelledby={titleId}>
      <h3 id={titleId}>{label}</h3>
      <p>Buscá por nombre o código. Elegí el resultado para agregarlo por su ID.</p>
      <div className="catalog-filters">
        <label className="catalog-query">
          Buscar {noun}
          <input type="search" value={query} disabled={disabled}
            placeholder="Ej. concreto, hormigon o un código…"
            onChange={e => {setQuery(e.target.value); setLimit(12);}} />
        </label>
        <label>Unidad
          <select value={unit} disabled={disabled} onChange={e => {setUnit(e.target.value); setLimit(12);}}>
            <option value="">Todas</option>
            {units.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Biblioteca
          <select value={origin} disabled={disabled} onChange={e => {setOrigin(e.target.value); setLimit(12);}}>
            <option value="">Todas</option><option value="personal">Personal</option><option value="standard">Estándar</option>
          </select>
        </label>
      </div>
      <small className="catalog-count" role="status">{matches.length} resultado{matches.length === 1 ? "" : "s"} con estos filtros.</small>
      <div className="catalog-results">
        {matches.slice(0, limit).map(entry => <div className="catalog-result" key={entry.id}>
          <div><strong>{entry.description}</strong>
            <small>{entry.code} · {entry.unit} · {entry.owner_id ? "Personal" : "Estándar"}</small>
            {meta && <small>{meta(entry)}</small>}
          </div>
          <button type="button" disabled={disabled}
            aria-label={`Agregar ${entry.code}: ${entry.description}`}
            onClick={() => void onSelect(entry.id)}>+ Agregar</button>
        </div>)}
        {!matches.length && <p className="catalog-empty">{rows.length ?
          "No encontramos coincidencias. Probá otra palabra o cambiá los filtros." :
          "La biblioteca está vacía. Creá o importá una actividad o insumo para comenzar."}</p>}
      </div>
      {matches.length > limit && <button type="button" className="secondary" disabled={disabled}
        onClick={() => setLimit(value => value + 12)}>Mostrar más resultados</button>}
      {(query || unit || origin) && <button type="button" className="secondary" disabled={disabled}
        onClick={() => {setQuery(""); setUnit(""); setOrigin(""); setLimit(12);}}>Limpiar filtros</button>}
    </section>
  );
}
