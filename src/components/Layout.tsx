import { NavLink, Outlet } from "react-router-dom";
import { ExchangeStatus } from "./ExchangeStatus";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";
export function Layout() {
  const { profile } = useAuth();
  return (
    <div className="shell">
      <aside>
        <NavLink className="brand" to="/">
          CargaBase<span>Tu próxima obra, bien calculada</span>
        </NavLink>
        <nav>
          {[
            ["/", "Resumen"],
            ["/proyectos", "Proyectos"],
            ["/biblioteca", "Actividades / APU"],
            ["/insumos", "Insumos"],
            ["/perfil", "Mi perfil"],
            ...(profile?.role === "admin"
              ? [["/admin/usuarios", "Usuarios"]]
              : []),
          ].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>
        <ExchangeStatus />
        <small>{profile?.full_name}</small>
        <button
          className="secondary"
          onClick={() => void supabase.auth.signOut()}
        >
          Cerrar sesión
        </button>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
