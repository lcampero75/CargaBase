# CargaBase

PWA para presupuestos de obras civiles con React + TypeScript (Vite), Supabase y Netlify. Biblioteca estándar y personal, APU, proyectos privados, versiones protegidas, análisis de costos y exportación Excel. Registro autónomo con confirmación de correo.

Actualización: [monedas, unidades, referencias automáticas y Excel](docs/CAMBIOS_MONEDAS_Y_EXCEL.md). Para instalaciones existentes, aplicar solo la nueva migración indicada allí.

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

No requiere Storage ni servicios serverless. La importación de bases APU/PRECIOS se realiza en el navegador con selección de actividades y reporte de incidencias; los datos importados son privados. Consultá [la actualización del importador](docs/CAMBIO_IMPORTACION.md) para instalaciones existentes. La biblioteca común se publica desde la cuenta administradora después de revisar sus costos.

Verificación local de la mejora de catálogo/desglose: `npm run check`, `npm test` (14 casos) y `npm run build` correctos. Se probaron los componentes en escritorio y viewport móvil con datos ficticios. La validación autenticada de Supabase/Netlify sigue pendiente; un build correcto no sustituye ese flujo. Ver [detalle y límites de la verificación](docs/MEJORAS_CATALOGO_Y_DESGLOSE.md). No se incluyen instrucciones de Git/GitHub ni configuración de Netlify paso a paso.

