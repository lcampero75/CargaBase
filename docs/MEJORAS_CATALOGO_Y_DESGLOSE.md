# Búsqueda de catálogo y desglose en pantalla

## Comportamiento

- Biblioteca de actividades e insumos: búsqueda sin depender de tildes, mayúsculas o el orden de las palabras. Admite sinónimos de obra y una omisión, sustitución o transposición pequeña.
- Los códigos se pueden buscar sin guiones; no se aplican correcciones aproximadas a sus dígitos. Nunca se elige una actividad automáticamente por parecido de nombre.
- Al agregar actividades o recursos se muestra un selector con código, descripción, unidad, origen personal/estándar y filtros. Se muestran doce resultados inicialmente y se pueden cargar más.
- La selección devuelve el ID existente. Se conservan las conversiones y las copias de precios y reglas; no se modifica el modelo de datos ni Supabase.
- Presupuestos: vista simple predeterminada en móviles, con ajustes y reglas generales plegados; vista técnica con el detalle abierto.
- Análisis: componentes por actividad y totales de materiales, mano de obra, equipos, gastos/GG, utilidad, impuestos y mayoración/redondeo. Incluye una fila para conceptos generales y sus bases de cálculo.
- “Gastos y GG” agrupa las reglas existentes de tipo `costo`; no reclasifica una regla por su nombre. Las reglas de utilidad e impuesto conservan su tratamiento.

## Cálculo y compatibilidad

El motor decimal original conserva su política de precisión interna. El único campo añadido a `calculateBudget` es `generalDetails`, para reutilizar en pantalla los importes ya calculados. No se cambian fórmulas, bases, monedas, impuestos, ajustes ni resultados anteriores. La pantalla presenta dos decimales; redondear componentes de forma independiente puede producir diferencias visuales de un centavo frente al total calculado con toda su precisión.

Se mantienen Auth, RLS, versiones protegidas, importación y exportación XLSX. No se añaden migraciones SQL, variables de entorno, servicios ni dependencias.

## Validación — 6 de noviembre de 2026

- `npm run check` y `npm run build`: correctos. Continúa el aviso de tamaño del bundle con ExcelJS.
- `npm test`: 14 casos de búsqueda, precisión, porcentajes y conciliación con el motor original. Requiere Node 22 con soporte de `--experimental-strip-types` (o Node 24).
- Componentes reales en escritorio: buscar “concreto”, elegir el ID del APU y cambiar cantidad a 2; total Bs 379,50, con materiales 200, MO 60, equipos 40, gastos 45 y utilidad 34,50.
- Componentes reales en viewport móvil 390 × 844: buscar “hormgion”, elegir el mismo ID y usar cantidad 3,333; total Bs 632,44. Se verificaron filtros por unidad y biblioteca. Ancho del contenido igual al disponible (375 px con barra de scroll); sin desplazamiento horizontal del documento. La tabla de desglose tiene scroll interno.
- `tests/ui.html` y `tests/mobile.html` son pantallas de verificación de componentes con datos ficticios y memoria local al montaje. No escriben en Supabase ni forman parte de los archivos publicados por la compilación Vite normal.

## Pendiente

No se hizo una prueba autenticada de extremo a extremo con el Supabase de producción. Faltan verificar creación/guardado, aprobación, recuperación después de recargar y exportación XLSX dentro de una sesión real. Los cambios quedan en una propuesta de revisión; no se modifica la rama principal, la configuración de Netlify ni los permisos.
