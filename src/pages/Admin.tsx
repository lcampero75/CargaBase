import { useEffect, useState, type FormEvent } from "react";
import { supabase, signupClient } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { Heading, Notice } from "../components/UI";
import { CurrencyPreference } from "../components/CurrencyPreference";
import type { Profile } from "../types";
export function Admin() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<Profile[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [form, setForm] = useState({
      name: "",
      email: "",
      password: "",
      role: "usuario",
    });
  async function load() {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("full_name");
    setRows(data || []);
    if (error) setMessage(error.message);
  }
  useEffect(() => {
    void load();
  }, []);
  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await signupClient.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.name },
          emailRedirectTo: location.origin + "/login",
        },
      });
      if (error) throw error;
      if (form.role === "admin" && data.user) {
        const { data: updated, error: roleError } = await supabase
          .from("profiles")
          .update({ role: "admin" })
          .eq("id", data.user.id)
          .select("id");
        if (roleError) throw roleError;
        if (!updated?.length)
          throw new Error(
            "No se pudo asignar el rol. Revisá si la cuenta ya existía.",
          );
      }
      setMessage(
        "Solicitud enviada. La cuenta debe confirmar su correo. Si ya existía, no se modificó su contraseña.",
      );
      setForm({ name: "", email: "", password: "", role: "usuario" });
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      await signupClient.auth.signOut({ scope: "local" });
      setBusy(false);
    }
  }
  async function change(id: string, role: string) {
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", id);
    setMessage(error?.message || "Rol actualizado.");
    await load();
    setBusy(false);
  }
  return (
    <>
      <Heading
        title="Usuarios"
        subtitle="El registro es público y cada usuario confirma su correo. Solo administradores asignan roles."
      />
      <Notice message={message} />
      <form className="card" onSubmit={create}>
        <h2>Crear usuario</h2>
        <div className="grid">
          <label>
            Nombre
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Correo
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Contraseña inicial
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <label>
            Rol
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="usuario">Usuario</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
        </div>
        <button disabled={busy}>Crear cuenta</button>
      </form>
      {rows.map((r) => (
        <article className="card" key={r.id}>
          <label>
            Nombre
            <input
              aria-label="Nombre de usuario"
              defaultValue={r.full_name}
              onBlur={async (e) => {
                if (e.target.value === r.full_name) return;
                const { error } = await supabase
                  .from("profiles")
                  .update({ full_name: e.target.value })
                  .eq("id", r.id);
                setMessage(error?.message || "Nombre actualizado.");
                await load();
              }}
            />
          </label>
          <small>{r.id}</small>
          <label>
            Rol
            <select
              disabled={busy || r.id === profile?.id}
              value={r.role}
              onChange={(e) => void change(r.id, e.target.value)}
            >
              <option value="usuario">Usuario</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
        </article>
      ))}
    </>
  );
}
export function MyProfile() {
  const { profile, reload } = useAuth();
  const [name, setName] = useState(profile?.full_name || ""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <Heading title="Mi perfil" />
      <CurrencyPreference />
      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const { error } = await supabase
            .from("profiles")
            .update({ full_name: name })
            .eq("id", profile!.id);
          setMessage(error?.message || "Perfil actualizado.");
          await reload();
          setBusy(false);
        }}
      >
        <label>
          Nombre
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <p>Rol: {profile?.role}</p>
        <button disabled={busy}>Guardar</button>
      </form>
      <Notice message={message} />
    </>
  );
}
