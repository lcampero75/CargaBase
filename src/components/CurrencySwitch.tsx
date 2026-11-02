import { useState } from "react";
import { CurrencySelect } from "./Selects";
import { dailyRates, factor, type Rates } from "../lib/currency";
export function CurrencySwitch({
  current,
  sources = [current],
  onApply,
  disabled = false,
  label = "Cambiar moneda y convertir importes",
}: {
  current: string;
  sources?: string[];
  onApply: (target: string, rates: Rates) => Promise<void> | void;
  disabled?: boolean;
  label?: string;
}) {
  const [target, setTarget] = useState(current),
    [quote, setQuote] = useState<Rates | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const distinct = Array.from(new Set([current, ...sources]));
  return (
    <fieldset disabled={disabled || busy}>
      <legend>{label}</legend>
      <label>
        Moneda de destino
        <CurrencySelect
          value={target}
          onChange={(v) => {
            setTarget(v);
            setQuote(null);
            setError("");
          }}
        />
      </label>
      <div className="toolbar">
        <button
          type="button"
          className="secondary"
          disabled={target === current && !sources.some((s) => s !== current)}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const rates = await dailyRates(true);
              distinct.forEach((s) => factor(s, target, rates));
              setQuote(rates);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Consultar cambio diario
        </button>
        {quote && (
          <button
            type="button"
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                if (quote.expiresAt <= Date.now())
                  throw new Error(
                    "La cotización venció. Consultala nuevamente.",
                  );
                await onApply(target, quote);
                setQuote(null);
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Aplicar conversión a {target}
          </button>
        )}
      </div>
      {quote && (
        <>
          <p>
            Referencia del {new Date(quote.date).toLocaleString("es-BO")}:{" "}
            {distinct
              .map(
                (s) =>
                  `1 ${s} = ${factor(s, target, quote).toPrecision(10)} ${target}`,
              )
              .join(" · ")}
            .
          </p>
          <small>
            Se multiplican los importes por el factor mostrado, sin redondear su
            precisión interna. Se convierten los precios, no los volúmenes ni
            porcentajes.
          </small>
        </>
      )}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <small>
        Referencia diaria de{" "}
        <a
          href="https://www.exchangerate-api.com"
          target="_blank"
          rel="noreferrer"
        >
          ExchangeRate-API
        </a>
        . Puede diferir de la tasa bancaria o del mercado paralelo. Si no hay
        una cotización vigente, se conserva la moneda y sus importes.
      </small>
    </fieldset>
  );
}
