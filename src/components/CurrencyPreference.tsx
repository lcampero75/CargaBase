import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";
import { CurrencySelect } from "./Selects";
import { CurrencySwitch } from "./CurrencySwitch";
export function CurrencyPreference({ initial = false }: { initial?: boolean }) {
  const { profile, reload } = useAuth();
  const [sources, setSources] = useState<string[]>([]);
  useEffect(() => {
    supabase.rpc("library_currencies").then(({ data, error }) => {
      if (data) setSources(data);
      if (error) setError(error.message);
    });
  }, [profile?.preferred_currency]);
  const [currency, setCurrency] = useState("BOB"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <section className="card">
      <h2>
        {initial ? "Elegí tu moneda de trabajo" : "Moneda de tu biblioteca"}
      </h2>
      <p>
        {initial
          ? "Se usará al crear proyectos e insumos. Tus archivos importados conservarán su moneda original; podés convertirlos desde tu perfil."
          : "Cambiarla convierte los precios de todos tus insumos y actividades personales. Los presupuestos existentes y la biblioteca estándar se conservan."}
      </p>
      {initial ? (
        <>
          <CurrencySelect
            value={currency}
            disabled={busy}
            onChange={setCurrency}
          />
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const { error } = await supabase
                .from("profiles")
                .update({ preferred_currency: currency })
                .eq("id", profile!.id);
              setError(error?.message || "");
              if (!error) await reload();
              setBusy(false);
            }}
          >
            Empezar en {currency}
          </button>
        </>
      ) : (
        <>
          <p>Moneda actual: {profile?.preferred_currency || "sin elegir"}</p>
          <CurrencySwitch
            current={profile?.preferred_currency || "BOB"}
            sources={sources}
            onApply={async (target, rates) => {
              const { error } = await supabase.rpc("convert_personal_library", {
                p_currency: target,
                p_rates: rates.rates,
                p_source: rates.source,
                p_date: rates.date,
              });
              if (error) throw error;
              await reload();
              setError(
                "Biblioteca convertida. Los presupuestos guardados no cambiaron.",
              );
            }}
          />
        </>
      )}
      {error && (
        <p role="status" className="notice">
          {error}
        </p>
      )}
    </section>
  );
}
