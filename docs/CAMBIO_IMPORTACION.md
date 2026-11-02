# Actualización: importar base de datos

La pantalla ahora importa una biblioteca personal de actividades y recursos asociados. No crea proyectos ni presupuestos, no requiere PRESUPUESTO, no exige 18 partidas y no publica costos en la biblioteca estándar.

## Instalar en una aplicación existente

1. En el mismo proyecto Supabase, ejecutar completo `supabase/migrations/20261028_import_library.sql` una vez. No volver a ejecutar setup.sql: ese archivo es solo para proyectos nuevos.
2. Actualizar el código con esta entrega y desplegarlo en Netlify. No requiere variables nuevas, buckets ni claves adicionales.
3. En la URL de Netlify abrir Biblioteca de APU → Importar base de datos. Elegir el libro, revisar incidencias/diferencias, desmarcar las actividades que no se quieran e importar las seleccionadas.

## Comportamiento

- Compatible con las hojas APU/PRECIOS y los bloques del formato de los dos libros proporcionados. No es un importador universal de cualquier estructura Excel.
- Cada bloque se analiza independientemente. Un error deja esa actividad pendiente y permite revisar las demás. Los errores de Excel, fórmulas sin resultado guardado y valores faltantes de precio/consumo no se reemplazan por cero.
- Importa la moneda activa de PRECIOS!A1, no ambas monedas simultáneamente ni conversiones nuevas. Un cero numérico explícito se conserva como tal.
- Usa resultados calculados guardados por Excel; no evalúa macros. Preserva valores de mano de obra y total de referencia.
- Las reglas consideran si el seguro está incluido o excluido del total de mano de obra del libro. Las bases no compatibles se marcan como incidencia. Se exige revisión de las diferencias antes de guardar: el motor no aplica el redondeo de líneas del Excel automáticamente.
- Los códigos incluyen una huella del archivo y la fila del bloque, sin prefijo San Matías. Importaciones parciales posteriores del mismo archivo pueden reutilizar recursos existentes, sin sobrescribir precios editados en la biblioteca. Las partidas conservan sus propios precios importados.
- Las mismas actividades del mismo archivo se rechazan como duplicadas. Desmarcarlas permite importar otras pendientes. Una copia modificada del libro tiene otra huella: debe revisarse para evitar duplicados conceptuales.
- El guardado de la selección es atómico, con RLS y sin crear presupuesto. Se guarda el nombre/huella de origen y la referencia por actividad, no el archivo.

## Diagnóstico del libro APU - DOLARES-BOLIVIANO.xlsm

Se identificaron 127 bloques en el XML del archivo. En el bloque de luminaria LED de 120 W, F1371 y H1371 contienen #N/A: las búsquedas de unidad/precio no encuentran coincidencia en PRECIOS. El total de ese APU también hereda el error. No corresponde inventar una unidad ni un precio. Debe corregirse la relación/insumo en una copia del libro y recalcularse, o dejar esa actividad pendiente.

## Verificación pendiente, solo en Netlify

- Comprobar compilación del despliegue y aplicar la migración sin errores.
- Subir ambos libros: detectar 18 y 127 bloques respectivamente, sin exigir PRESUPUESTO ni crear proyectos.
- El bloque de luminaria debe figurar pendiente con celda y causa, sin precio cero. Revisar todas las demás incidencias.
- Seleccionar algunas actividades válidas, aceptar diferencias, importar y confirmar su persistencia privada y recursos asociados. Otro usuario no debe verlas.
- Reimportar las mismas debe rechazarse sin guardado parcial; desmarcarlas e importar otras debe reutilizar recursos sin sobreescribir ediciones.
- Confirmar que los presupuestos/importaciones existentes no se alteran.

No se ejecutaron compilación ni pruebas de aplicación locales. La inspección del Excel confirma la estructura y el error de origen; no sustituye la verificación funcional del importador desplegado.
