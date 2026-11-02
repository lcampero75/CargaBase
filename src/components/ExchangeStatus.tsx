import { useEffect, useState } from "react";
import { dailyRates, type Rates } from "../lib/currency";
export function ExchangeStatus() {
  const [rates, setRates] = useState<Rates | null>(null),
    [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    async function update() {
      try {
        const value = await dailyRates();
        if (mounted) {
          setRates(value);
          setError(false);
        }
      } catch {
        if (mounted) setError(true);
      }
    }
    void update();
    const interval = setInterval(() => void update(), 30 * 60 * 1000);
    const show = () => {
      if (document.visibilityState === "visible") void update();
    };
    document.addEventListener("visibilitychange", show);
    return () => {
      mounted = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", show);
    };
  }, []);
  return (
    <small>
      {error
        ? "No se pudo actualizar la cotización. Se conservan tus precios."
        : rates
          ? `Cotización de referencia: ${new Date(rates.date).toLocaleDateString("es-BO")}`
          : "Consultando referencia cambiaria…"}
      <br />
      <a
        href="https://www.exchangerate-api.com"
        target="_blank"
        rel="noreferrer"
      >
        ExchangeRate-API
      </a>
    </small>
  );
}
