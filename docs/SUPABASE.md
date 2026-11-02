# Configuración única de Supabase

Usar un proyecto nuevo. No hay que crear tablas ni políticas a mano: están todas en `supabase/setup.sql`, dentro de una transacción.

1. Creá una sola cuenta inicial en Authentication → Add user, con tu correo y contraseña; confirmá esa cuenta inicial desde el dashboard si corresponde.
2. En setup.sql reemplazá REEMPLAZAR_POR_TU_CORREO por el correo de esa cuenta. No es una contraseña ni una clave. Pegá el archivo completo una sola vez en SQL Editor y ejecutalo. Si falta la cuenta o hay un error, toda la transacción se revierte; corregí la causa antes de repetir.
3. Conservá habilitado el registro por correo y la confirmación de correo en Authentication. En URL Configuration configurá la URL pública del despliegue como Site URL y autorizá esa misma URL con las rutas /login y /actualizar-clave para confirmación y recuperación. Usá direcciones exactas, sin comodines generales para producción.
4. Las dos variables del frontend están en .env.example; se cargan en el despliegue. La anon key es pública: los permisos los controla RLS. No usar claves privilegiadas.

Las opciones de Auth y URLs no pueden establecerse por el SQL de tablas ni por la anon key. Son configuración única necesaria para entregar correos con enlaces al sitio correcto. El correo de prueba incluido por Supabase tiene restricciones de destinatarios y frecuencia; para registro público real hace falta configurar el proveedor de correo de Auth (SMTP) en Supabase, sin agregar variables ni claves al frontend. Un rechazo de envío no se resuelve desactivando RLS.

## Registro y roles

/registro crea la cuenta; el trigger crea el perfil con role=usuario ignorando cualquier rol enviado en metadata. La persona confirma su correo y entra sin aprobación del administrador. /admin/usuarios también puede crear una cuenta con un segundo cliente no persistente: mantiene la sesión administrativa. Luego actualiza el rol con el cliente principal y RLS. El usuario nuevo debe confirmar su correo igualmente.

Los usuarios editan su nombre, nunca su rol. Solo admins gestionan nombres y roles ajenos. No se ofrece cambiar el propio rol administrativo. No se exponen correos de auth.users en listados: el panel identifica por nombre e ID. No incluye eliminación de cuentas de Auth, invitaciones administrativas privilegiadas ni reinicio de contraseñas ajenas; cada persona usa recuperación por correo.

No se necesita Storage, configuración manual de tablas, Edge Functions ni otra variable de aplicación. La importación de bases de datos se realiza desde la app una vez iniciada sesión. Para instalaciones existentes, aplicar una vez la migración indicada en CAMBIO_IMPORTACION.md, sin repetir setup.sql. No publica esos costos en la biblioteca común automáticamente.
