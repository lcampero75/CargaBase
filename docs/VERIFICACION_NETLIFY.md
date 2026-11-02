# Verificación exclusivamente en Netlify

Estado inicial: casos pendientes. No se ejecutaron pruebas de aplicación ni compilación local. Registrar URL, fecha, versión desplegada, resultado y evidencia de cada caso. Un build verde no sustituye los casos funcionales.

Prerequisitos: SQL instalado, cuenta admin inicial, confirmación y URLs de Auth configuradas, dos variables del frontend presentes y sitio desplegado. La compilación ocurre en Netlify mediante el comando de netlify.toml. No se incluyen instrucciones de Git/GitHub ni un tutorial de Netlify.

## Despliegue y rutas

- El build de Netlify termina sin errores de TypeScript ni Vite.
- Abrir directamente /admin, /proyectos y /biblioteca y refrescar: debe conservar la app y redirigir a login cuando corresponda, nunca responder 404 por una ruta SPA.
- Sin las variables mostrar configuración pendiente, no una pantalla blanca.
- En teléfono, revisar formularios, tablas desplazables, navegación y opción de instalar según soporte del navegador. Desconectar internet y navegar: mostrar aviso sin permitir edición offline. Volver a conectar.

## Registro, sesión y permisos

- Registrarse con una cuenta nueva desde /registro. Antes de confirmar el correo no poder iniciar sesión; después poder hacerlo sin aprobación administrativa.
- Admin → panel → crear otra cuenta → comprobar que la sesión sigue siendo del admin. Confirmar correo del nuevo usuario, salir y entrar con él.
- El usuario solo ve navegación normal; /admin no permite gestionar usuarios.
- Editar nombre propio; confirmar que no puede cambiar su rol mediante una petición directa con su sesión en las herramientas de desarrollo del navegador.
- Con dos usuarios A/B y datos propios, intentar consultar y actualizar IDs de proyectos y versiones de B desde la sesión A usando la API de Supabase en el navegador: lectura vacía o denegada, ninguna modificación. Repetir con admin: no debe leer proyectos privados de B.
- Intentar actualizar el role de otro perfil y publicar una actividad estándar como usuario: debe fallar. El admin puede asignar el rol a otra cuenta desde su panel.
- Recuperación de contraseña envía un enlace a la URL desplegada /actualizar-clave y permite cambiar la contraseña de la sesión de recuperación.

## APU y presupuestos

- Crear insumo por 10 BOB, consumo 2 por unidad de actividad. Sin reglas, costo unitario 20. Cantidad de obra 3: parcial 60.
- Agregar utilidad 10% sobre directo: unitario 22, total 66, utilidad 6 y margen 9,09%. Cambiar la descripción del insumo no rompe vínculos existentes.
- En ese presupuesto, mayoración 5% y sin redondeo: unitario 23,10. Activar múltiplo de 5: unitario 25, parcial 75. Utilidad explícita sigue en 6; ajustes se muestran por separado (9 por las tres unidades). Desactivar ambos vuelve a 66.
- Al incorporar un APU USD en presupuesto BOB, convertirlo con referencia diaria. Usar los casos de CAMBIOS_MONEDAS_Y_EXCEL.md para cambios de moneda y fallos de cotización.
- Guardar, recargar y verificar persistencia de cantidades, reglas, moneda y ajustes. Cambiar precio en biblioteca no altera el presupuesto guardado.
- Aprobar: ya no puede editarse; una petición directa a la API tampoco modifica partidas ni reglas. Cerrar aprobado conserva datos. Duplicar crea borrador con número siguiente. Dos duplicaciones simultáneas no repiten número.
- Intentar aprobar presupuesto vacío, precio negativo y consumo negativo por API: rechazados por SQL.
- Salir de un presupuesto con cambios debe advertir del descarte.

## Importación de bases y Excel

Seguir los casos de CAMBIO_IMPORTACION.md para los dos libros proporcionados. La importación no crea presupuestos: incorporar actividades seleccionadas a uno nuevo desde la biblioteca y comparar cantidades, reglas y resultados. Exportar .xlsx y comprobar presupuesto, desglose, resumen, reglas generales y una hoja por APU. No modificar los originales.

Limitaciones del MVP: no registro de gastos reales, no cronograma ni promesa de duración derivada automáticamente,  no edición sin conexión, no importador universal, no macros. El motor no valida normativa fiscal; porcentajes y bases son decisiones del usuario.

Ver también los casos nuevos en CAMBIOS_MONEDAS_Y_EXCEL.md (monedas, unidades, códigos, precios y nuevo Excel).
