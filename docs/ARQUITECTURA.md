# CargaBase · alcance confirmado

PWA React + TypeScript + Vite. Supabase proporciona Auth/Postgres y Netlify aloja el frontend. Solo se usan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. No hay funciones serverless ni claves administrativas. La primera usuaria o usuario administrador se configura una vez; todas las demás cuentas pueden registrarse por sí mismas y confirmar su correo.

## Producto

Primero uso personal, preparado para múltiples usuarios aislados. Roles: admin y usuario, sin distinción por profesión. Biblioteca estándar compartida de lectura; biblioteca personal editable; proyectos privados incluso frente a otros administradores. El admin gestiona perfiles y biblioteca estándar, no proyectos ajenos.

Flujo: biblioteca → proyecto → presupuesto → actividades y cantidades → revisión de costos/reglas → versión aprobada → exportación Excel. Para modificar una versión aprobada/cerrada se duplica como nuevo borrador. Ganancia y plazo son estimados; no hay costos reales, inventario, pagos, personal ni programación de tareas. Cada presupuesto tiene moneda elegida en lista; las conversiones explícitas usan la referencia diaria e incluyen cotización y fecha. La actualización diaria no altera históricos. Mayoración adicional y redondeo superior a un múltiplo son opcionales y se identifican por separado de la utilidad. Los montos internos no se redondean: los dos decimales de pantalla son solo presentación.

## Rutas

/login, /registro, /recuperar-clave, /actualizar-clave; / (resumen), /proyectos, /proyectos/:id, /biblioteca, /insumos, /apu/:id (incluye nueva), /importar, /presupuestos/:id, /presupuestos/:id/analisis, /perfil, /admin/usuarios. /admin redirige al panel. React Router y ambas reglas SPA permiten acceso directo.

## Datos y decisión de implementación

- profiles → auth.users; rol y nombre.
- resources: código, propietario opcional, descripción, categoría, unidad, precio, moneda.
- activities: código, propietario opcional, descripción, unidad, composición, reglas y referencia de importación.
- projects: dueño, nombre, cliente, ubicación, moneda, días calendario.
- budgets → projects.
- budget_versions → budgets: número, estado, moneda, plazo, ajustes, partidas y reglas.

Para guardar un APU y una versión de presupuesto de forma atómica, el detalle de recursos/reglas y partidas propuesto inicialmente como tablas hijas se almacena como JSONB validado en Postgres. Los IDs siguen siendo estables; las copias de descripción, unidad, cantidades, precios y reglas viven en cada versión. Un cambio en el catálogo no cambia versiones anteriores. Los IDs de origen son referencias de trazabilidad dentro del snapshot, no claves foráneas que puedan borrar su historia.

No se guardan totales derivados proporcionados por el navegador. La actualización CAMBIOS_MONEDAS_Y_EXCEL.md agrega preferencia de moneda, cotizaciones, catálogos de unidades y códigos automáticos. El motor usa decimal.js y calcula recursos, reglas ordenadas, utilidad, impuestos y ajustes. Las bases pueden ser categorías, costo directo, subtotal acumulado o componentes explícitos (categorías y conceptos anteriores). En reglas generales, directo significa suma de partidas ajustadas. No hay tasas fiscales obligatorias. SQL valida montos no negativos y dependencias de reglas; los triggers impiden cambios en versiones protegidas, también desde la API.

Las funciones invoker de Postgres crean presupuesto, duplican versión e importan bibliotecas atómicamente bajo RLS. import_san_matias se conserva como RPC heredada para compatibilidad; la interfaz usa import_library. Son funciones SQL de la base, no Edge Functions. is_admin usa SECURITY DEFINER con search_path vacío para evitar recursión de RLS; el trigger de Auth también lo requiere para crear el perfil.

## Archivos / PWA

No necesita bucket. La importación lee el Excel en el navegador, nunca ejecuta VBA ni sube el archivo. La exportación produce .xlsx sin macros. El importador admite libros APU/PRECIOS con bloques de cantidad variable del formato proporcionado; no cualquier diseño Excel. No requiere PRESUPUESTO ni crea uno al importar. Las actividades con incidencias quedan pendientes y se puede seleccionar cuáles importar. Usa resultados de fórmulas guardados: si faltan, pide guardar una copia recalculada con Excel. Muestra diferencias y exige aceptación explícita. La moneda del libro y los precios de mano de obra se conservan. La importación inicial es privada; el admin puede publicar actividades e insumos estándar después de revisarlos.

PWA con manifest, iconos y service worker online-first. No guarda datos de proyectos ni respuestas de Supabase en caché. Sin conexión muestra un aviso; no permite editar offline. Instalación sujeta al soporte del navegador.

## Pendiente de validación

No se ejecutó npm run dev, npm run build ni pruebas funcionales locales. El despliegue de Netlify debe compilar con npm run build y los casos de VERIFICACION_NETLIFY.md se ejecutan en su URL. No se afirma que compilación, SQL o flujos funcionales estén verificados hasta completar ese proceso. No hay publicación automática desde esta tarea.
