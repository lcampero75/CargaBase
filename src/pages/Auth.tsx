import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Field, Notice } from "../components/UI";
export function AuthPage() {
  const path = useLocation().pathname,
    nav = useNavigate();
  const register = path === "/registro",
    reset = path === "/recuperar-clave",
    update = path === "/actualizar-clave";
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (register) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: window.location.origin + "/login",
          },
        });
        if (error) throw error;
        setMessage(
          "Revisá tu correo para confirmar la cuenta. Si ya tenés cuenta, iniciá sesión.",
        );
      } else if (reset) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/actualizar-clave",
        });
        if (error) throw error;
        setMessage(
          "Si el correo está registrado, recibirás un enlace para cambiar tu contraseña.",
        );
      } else if (update) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        nav("/");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        nav("/");
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <Link className="brand" to="/">
        CargaBase<span>Presupuestos con fundamento</span>
      </Link>
      <section className="card">
        <h1>
          {register
            ? "Creá tu cuenta"
            : reset
              ? "Recuperar acceso"
              : update
                ? "Nueva contraseña"
                : "Bienvenido"}
        </h1>
        <form onSubmit={submit}>
          {register && (
            <Field label="Nombre">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          )}
          {!update && (
            <Field label="Correo">
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          )}
          {!reset && (
            <Field label="Contraseña (mínimo 8 caracteres)">
              <input
                type="password"
                autoComplete={
                  register || update ? "new-password" : "current-password"
                }
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
          )}
          <button disabled={busy}>
            {busy
              ? "Procesando…"
              : register
                ? "Registrarme"
                : reset
                  ? "Enviar enlace"
                  : update
                    ? "Guardar contraseña"
                    : "Entrar"}
          </button>
        </form>
        <Notice message={message} />
        <p>
          <Link to="/login">Ingresar</Link> ·{" "}
          <Link to="/registro">Crear cuenta</Link> ·{" "}
          <Link to="/recuperar-clave">Olvidé mi contraseña</Link>
        </p>
      </section>
    </main>
  );
}
