import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
export function Dashboard() {
  const { profile } = useAuth();
  const [counts, setCounts] = useState([0, 0, 0]),
    [message, setMessage] = useState("");
  useEffect(() => {
    Promise.all(
      ["projects", "activities", "resources"].map((t) =>
        supabase.from(t).select("id", { count: "exact", head: true }),
      ),
    ).then((results) => {
      setCounts(results.map((r) => r.count || 0));
      setMessage(results.find((r) => r.error)?.error?.message || "");
    });
  }, []);
  return (
    <>
      <Heading
        title={`Tu próxima obra empieza acá, ${profile?.full_name.split(" ")[0] || ""}`}
        subtitle="Construí tu biblioteca una vez. Presupuestá cada obra con sus propios precios."
      />
      <Notice message={message} />
      <div className="metrics">
        {[
          "Proyectos propios",
          "Actividades disponibles",
          "Insumos disponibles",
        ].map((label, i) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{counts[i]}</strong>
          </article>
        ))}
      </div>
      <section className="hero">
        <span>DE LA EXPERIENCIA AL PRESUPUESTO</span>
        <h2>
          Menos celdas.
          <br />
          Más control de tu obra.
        </h2>
        <p>
          Seleccioná actividades, definí volúmenes y revisá el costo antes de
          cotizar.
        </p>
        <Link className="button" to="/proyectos">
          Preparar un presupuesto
        </Link>{" "}
        <Link className="button secondary" to="/biblioteca">
          Ver mi biblioteca
        </Link>
      </section>
      <div className="cards">
        <article className="card">
          <h2>1. Tu base de trabajo</h2>
          <p>
            Agregá insumos y APU, o importá una base de datos a tu biblioteca
            privada.
          </p>
        </article>
        <article className="card">
          <h2>2. Cada obra, su versión</h2>
          <p>
            Los cambios de precios de hoy no alteran tus presupuestos guardados.
          </p>
        </article>
        <article className="card">
          <h2>3. Números claros</h2>
          <p>
            Consultá recursos, utilidad prevista y ajustes antes de exportar a
            Excel.
          </p>
        </article>
      </div>
    </>
  );
}
