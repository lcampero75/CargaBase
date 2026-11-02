# Monedas, unidades, precios y Excel

## Actualizar una instalación existente

Aplicar una vez `supabase/migrations/20261029_currency_catalogs.sql` en el mismo proyecto Supabase. Requiere las tablas originales y la migración de importación del 28/10. Si ya se aplicó esa migración anterior, no repetirla. No ejecutar setup.sql sobre un proyecto que ya tenga datos. Luego actualizar el código y desplegar en Netlify. Solo se mantienen las dos variables públicas de Supabase.

En una instalación nueva, setup.sql ya incluye todos los cambios dentro de una sola transacción.

## Comportamiento

- Al ingresar por primera vez, cada usuario elige moneda de trabajo de una lista. Los nuevos proyectos e insumos usan esa preferencia.
- La lista contiene códigos internacionales con nombres en español. Solo se convierte una pareja si el proveedor publica sus tasas. Un código válido de la lista no garantiza una cotización disponible.
- Se consulta el endpoint público `https://open.er-api.com/v6/latest/USD` desde el navegador, sin API key ni backend adicional. Se identifica al proveedor ExchangeRate-API y fecha de referencia. No se anuncia como un servicio de Google ni garantiza igualdad exacta con su buscador.
- La referencia diaria usa caché hasta la próxima actualización y se refresca al volver a la app/consultar la conversión. No se revalorizan automáticamente presupuestos históricos. Las cotizaciones internacionales pueden diferir del cambio comercial, bancario o paralelo en Bolivia.
- Convertir de A a B multiplica el precio por tasa(B)/tasa(A), con base USD y la misma instantánea. La operación inversa aplica el cociente inverso. No se redondea la precisión interna. Se conservan cantidades, consumos y porcentajes.
- Mi perfil permite convertir la biblioteca personal completa en una transacción (insumos + composiciones de APU + preferencia). No toca biblioteca estándar ni presupuestos existentes. Se registra proveedor, fecha y tasas en exchange_events.
- La actividad permite convertir su composición. El presupuesto convierte sus partidas y el múltiplo monetario del redondeo; se guarda el historial de cotizaciones al guardar el borrador. Una versión aprobada requiere copia a borrador. Una actividad incorporada a un presupuesto en otra moneda se convierte antes de añadirla; cada recurso convertido conserva referencia del precio/moneda original y cotización.
- El importador permite convertir recursos y actividades en la vista previa. Original y comparación se muestran en la moneda elegida tras convertir; la referencia del archivo original se conserva.
- Si falla la API, CORS, la conexión o la tasa está vencida, no se cambia la moneda ni se reemplazan precios por cero. La red de este entorno devolvió 403 para el proveedor; falta comprobar acceso/CORS desde Netlify.

## Identificadores y unidades

Los UUID vinculan los datos aunque cambie el nombre. Las referencias humanas APU-00000001 / INS-00000001 se generan por secuencias de la base, compartidas entre usuarios. No se escriben en formularios. Los registros importados conservan su referencia determinista para detectar duplicados y los registros anteriores conservan sus códigos. Nadie necesita inventar un código para usar la app.

Las unidades se eligen de listas; se reconocen alias importados como M3/m³ y hr/h. Una unidad antigua no reconocida se muestra como importada para no cambiar su significado. No se convierten dimensiones físicas automáticamente (m² a m³ no es un cambio de etiqueta).

## Precios y porcentajes

Los precios se editan en Insumos. El editor de composición solo permite consumo y observaciones; «Traer precios actuales de Insumos» actualiza de forma explícita la copia de un APU o borrador. Los presupuestos conservan instantáneas, por lo que actualizar catálogo no altera una oferta aprobada. No son dos tablas que se sobrescriban accidentalmente: son catálogo e historial.

La interfaz ofrece «Gastos adicionales, utilidad e impuestos» y «¿Sobre qué importe se aplica?» en vez de campos técnicos ambiguos. Los conceptos tienen un propósito real: sumar cargas, herramientas, indirectos, utilidad e impuestos con bases explícitas. Ejemplo: costo directo 100 + utilidad 10% sobre ese costo = 110. Si se elimina un concepto usado por otro, se solicita retirar primero la dependencia.

## Excel

Archivo: `Nombre del proyecto - Presupuesto vN.xlsx`. Hojas: PRESUPUESTO, DESGLOSE, APU y RESUMEN. APU reúne fichas con proyecto, actividad, unidad, materiales, mano de obra, equipos, consumos, precios, subtotales, porcentajes y bases, mayoración/redondeo y precio final. Contiene fórmulas con valores calculados guardados, formato y saltos de impresión entre fichas. Los enlaces de las descripciones llevan a su ficha. No usa hojas APU1/APU2 ni expone JSON de reglas al cliente.

Se genera un libro nuevo, sin modificar los Excel originales ni copiar macros. No pretende replicar su diseño celda por celda. Los porcentajes generales se ven en el presupuesto y en el total; cada APU muestra los propios de su actividad.

## Verificación pendiente en Netlify

No se ejecutaron servidor, build, typecheck ni pruebas locales. Formatear/revisar el código no prueba el comportamiento. Para validar:

1. Aplicar migración y verificar build del despliegue; cuenta existente/nueva debe elegir moneda una sola vez.
2. Crear actividad e insumo sin códigos manuales; repetir con otro usuario y confirmar referencias distintas, manteniendo aislamiento.
3. Elegir unidades; verificar que hr/h se consideran equivalentes al actualizar precios.
4. Ver fecha/proveedor de la tasa en la URL real. Si no responde la API, los precios y monedas deben quedar intactos.
5. Convertir BOB → USD y luego USD → BOB con una misma referencia; comprobar cociente de tasas, no intercambio de etiquetas. Las cotizaciones de días diferentes pueden producir otra equivalencia. Cantidades y porcentajes no cambian.
6. Convertir biblioteca desde perfil y comprobar insumos/composiciones en nueva moneda; presupuestos previos intactos. Confirmar también una biblioteca importada cuya moneda difiere de la preferencia.
7. Convertir un borrador, guardar y recargar; conservar historial de cambio. Copiar aprobado y convertir solo la copia.
8. Editar precio en Insumos; confirmar que no es editable en APU y que el botón explícito actualiza su copia sin tocar otra versión. Al agregar un APU en moneda diferente debe convertirse antes de incluirlo.
9. Exportar desde proyecto de nombre reconocible. Abrir archivo y comparar pantalla/Excel (subtotales, porcentajes, ajustes y total); recalcular fórmulas, usar enlaces y revisar impresión de las fichas.
10. Abrir biblioteca con más de 1000 registros: la lectura de catálogos se realiza en páginas, sin truncar silenciosamente la respuesta inicial de Supabase. Para volúmenes muy grandes corresponde paginar también la interfaz y medir rendimiento.

## Capacidad

No hay un máximo único determinado por React o Netlify. Autenticación, disco Postgres, conexiones, CPU, transferencia y correo de confirmación tienen límites independientes. Los usuarios activos mensuales no son usuarios simultáneos. El tamaño real incluye índices y versiones/snapshots.

Como referencia no verificada a fecha de esta entrega: Supabase Free ha publicado 500 MB de base de datos, 50 000 usuarios activos mensuales y 1 GB de Storage. Pro ha publicado 8 GB de base y 100 000 usuarios activos mensuales incluidos, con extras sujetos a facturación. Revisar https://supabase.com/pricing y Usage/Billing del proyecto: el acceso a precios oficiales fue bloqueado en esta sesión y no se confirma su vigencia. Esta app no necesita Storage para sus Excel procesados en el navegador.

No se prometen decenas de miles de usuarios concurrentes ni cantidad fija de presupuestos sin medir. Como cálculo ilustrativo: 300 MB asignados a versiones / 50 KB medidos por versión ≈ 6000 versiones, antes de otros datos/índices y variaciones de tamaño. Es una división de ejemplo, no una prueba de carga. Para el uso personal y primeras pruebas, el plan gratuito sirve como punto de partida; antes de vender, medir y definir plan, respaldo, correo y límites por cuenta.
