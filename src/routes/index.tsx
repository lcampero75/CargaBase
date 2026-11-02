import { Navigate, Outlet, createBrowserRouter } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { configured } from "../lib/supabase";
import { Layout } from "../components/Layout";
import { AuthPage } from "../pages/Auth";
import { Dashboard } from "../pages/Dashboard";
import { Resources } from "../pages/Resources";
import { Library, ActivityEditor } from "../pages/Activities";
import { Projects, ProjectDetail } from "../pages/Projects";
import { Budget } from "../pages/Budget";
import { Admin, MyProfile } from "../pages/Admin";
import { CurrencyPreference } from "../components/CurrencyPreference";
import { ImportPage } from "../pages/Import";
function Guard() {
  const { session, profile, loading, error, reload } = useAuth();
  if (!configured)
    return (
      <main className="auth">
        <h1>Falta conectar Supabase</h1>
        <p>
          Configurá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el despliegue
          y volvé a desplegar.
        </p>
      </main>
    );
  if (loading) return <p>Cargando sesión…</p>;
  if (!session) return <Navigate to="/login" replace />;
  if (!profile)
    return (
      <main>
        <h1>No pudimos cargar tu perfil</h1>
        <p>{error || "Comprobá que el SQL inicial esté instalado."}</p>
        <button onClick={() => void reload()}>Reintentar</button>
      </main>
    );
  if (!profile.preferred_currency)
    return (
      <main className="auth">
        <CurrencyPreference initial />
      </main>
    );
  return <Outlet />;
}
function AdminGuard() {
  return useAuth().profile?.role === "admin" ? (
    <Admin />
  ) : (
    <Navigate to="/" replace />
  );
}
export const router = createBrowserRouter([
  { path: "/login", element: <AuthPage /> },
  { path: "/registro", element: <AuthPage /> },
  { path: "/recuperar-clave", element: <AuthPage /> },
  { path: "/actualizar-clave", element: <AuthPage /> },
  {
    element: <Guard />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: "/proyectos", element: <Projects /> },
          { path: "/proyectos/:id", element: <ProjectDetail /> },
          { path: "/biblioteca", element: <Library /> },
          { path: "/apu/:id", element: <ActivityEditor /> },
          { path: "/insumos", element: <Resources /> },
          { path: "/presupuestos/:id", element: <Budget /> },
          { path: "/presupuestos/:id/analisis", element: <Budget /> },
          { path: "/perfil", element: <MyProfile /> },
          {
            path: "/admin",
            element: <Navigate to="/admin/usuarios" replace />,
          },
          { path: "/admin/usuarios", element: <AdminGuard /> },
          { path: "/importar", element: <ImportPage /> },
          {
            path: "*",
            element: (
              <main>
                <h1>Página no encontrada</h1>
                <a href="/">Volver al inicio</a>
              </main>
            ),
          },
        ],
      },
    ],
  },
]);
