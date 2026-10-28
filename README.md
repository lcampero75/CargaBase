# CargaBase

PWA para presupuestos de obras civiles con React + TypeScript (Vite), Supabase y Netlify. Biblioteca estándar y personal, APU, proyectos privados, versiones protegidas, análisis de costos y exportación Excel. Registro autónomo con confirmación de correo.

## Entregables

- [Alcance, rutas, permisos y modelo de datos](docs/ARQUITECTURA.md).
- [Configuración inicial de Supabase](docs/SUPABASE.md) y [SQL completo](supabase/setup.sql).
- [Checklist de verificación en la URL de Netlify](docs/VERIFICACION_NETLIFY.md).
- `.env.example`: únicamente VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY, sin valores.
- `netlify.toml` y `public/_redirects`: compilación remota y fallback SPA.

```text
src/
  components/   Formularios de recursos/reglas, layout y componentes comunes
  pages/        Auth, usuarios, biblioteca, APU, proyectos, presupuestos e importación
  lib/          Clientes Supabase, cálculo decimal e importación/exportación Excel
  routes/       Router y protección de pantallas
  hooks/        Sesión y perfil
  types/        Entidades de dominio
public/         Manifest, iconos, service worker y redirects
supabase/       Instalación SQL única
```

No requiere Storage ni servicios serverless. La importación del libro de San Matías se realiza en el navegador con revisión previa; los datos importados son privados. La biblioteca común se publica desde la cuenta administradora después de revisar sus costos.

No se ejecutan pruebas locales: compilación y validación funcional pendientes en Netlify. Tener código escrito o dependencias instaladas no equivale a un despliegue validado. No se incluyen instrucciones de Git/GitHub ni configuración de Netlify paso a paso.
