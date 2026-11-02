import {
  CURRENCIES,
  UNITS,
  normalizeUnit,
  currencyName,
} from "../lib/catalogs";
export function CurrencySelect({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <select
      aria-label="Moneda"
      required
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Elegí una moneda
      </option>
      {value && !CURRENCIES.some((c) => c.code === value) && (
        <option value={value}>{currencyName(value)}</option>
      )}
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
export function UnitSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const normalized = normalizeUnit(value);
  return (
    <select
      aria-label="Unidad"
      required
      value={normalized}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Elegí una unidad
      </option>
      {normalized && !UNITS.some(([k]) => k === normalized) && (
        <option value={normalized}>{normalized} · importada</option>
      )}
      {UNITS.map(([code, name]) => (
        <option key={code} value={code}>
          {code} — {name}
        </option>
      ))}
    </select>
  );
}
