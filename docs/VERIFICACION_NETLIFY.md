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
- Un insumo USD en presupuesto BOB impide cálculo/aprobación hasta corregir moneda y precio explícitamente. Cambiar moneda no convierte importes.
- Guardar, recargar y verificar persistencia de cantidades, reglas, moneda y ajustes. Cambiar precio en biblioteca no altera el presupuesto guardado.
- Aprobar: ya no puede editarse; una petición directa a la API tampoco modifica partidas ni reglas. Cerrar aprobado conserva datos. Duplicar crea borrador con número siguiente. Dos duplicaciones simultáneas no repiten número.
- Intentar aprobar presupuesto vacío, precio negativo y consumo negativo por API: rechazados por SQL.
- Salir de un presupuesto con cambios debe advertir del descarte.

## San Matías y Excel

- Subir el libro original en /importar. Debe detectar exactamente 18 actividades y 18 partidas. Revisar precios de mano de obra, cantidades, notas, moneda y diferencias de la vista previa frente al libro.
- Si hay diferencias mayores al redondeo esperado, investigar antes de aceptar: los resultados guardados del libro pueden estar desactualizados. No afirmar equivalencia hasta contrastar cada partida.
- Confirmar la importación y comprobar que todos los registros son privados. Repetirla: debe rechazar códigos duplicados sin dejar registros parciales.
- Copiar una actividad estándar y editar la copia sin alterar la original ni presupuestos existentes.
- Exportar .xlsx; abrirlo y revisar presupuesto, desglose, reglas generales, resumen y 18 hojas APU. Comparar cantidades y total con la pantalla; verificar utilidad, impuestos y ajustes por separado. El Excel original no se modifica.

Limitaciones del MVP: no registro de gastos reales, no cronograma ni promesa de duración derivada automáticamente, no conversión de moneda, no edición sin conexión, no importador universal, no macros. El motor no valida normativa fiscal; porcentajes y bases son decisiones del usuario.
