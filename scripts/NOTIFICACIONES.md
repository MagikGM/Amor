# Activar notificaciones de Pollitos

## Selección acordada

D1–D4 (diario), A1–A3 (álbum), C1 (nuevo boletito), E1–E6 (especiales). C2, C3 y C4 quedan excluidas del cliente y del servicio. Marcos recibe «pollito» y se refiere a Fany como «pollita»; Fany recibe «pollita» y se refiere a Marcos como «pollito». No se incluyen textos privados de los apartados.

## Configuración (una vez, propietario)

1. Firebase Console → proyecto **para-fany** → Configuración del proyecto → Cloud Messaging → Configuración web / certificados Web Push. Generar par de claves si no existe y copiar únicamente la clave pública VAPID. Ponerla en `window.FANY_VAPID_KEY` de `docs/config.js`. No pegar claves privadas ni credenciales de cuentas de servicio en GitHub.
2. Publicar el archivo completo `firestore.rules` desde Firestore Database → Reglas. No modificar las reglas del diario ni hacer públicos los datos.
3. En Google Cloud, comprobar que Cloud Firestore API y Firebase Cloud Messaging API (HTTP v1) estén habilitadas en **para-fany**. Crear un proyecto NUEVO de Apps Script con la misma cuenta propietaria de Drive y con acceso IAM al proyecto Firebase. No sustituir Album.gs ni desplegar este proyecto como aplicación web. En Configuración del proyecto, vincular el proyecto estándar de Google Cloud `para-fany` con su número de proyecto; configurar consentimiento OAuth si Google lo solicita. La cuenta ejecutora debe poder leer Firestore y enviar FCM (roles adecuados de IAM, por ejemplo Cloud Datastore Viewer y Firebase Cloud Messaging API Admin). No conceder esos roles a usuarios externos.
4. Copiar `Avisos.gs` al código del proyecto nuevo. Mostrar el manifiesto appsscript.json desde Configuración y copiar `Avisos.appsscript.json`. Guardar. Ejecutar `instalarAvisos` desde el editor y aceptar los permisos. No implementar públicamente. Verificar que existe un activador de tiempo para `revisarAvisos` cada 15 minutos. La primera ejecución toma una referencia del estado actual sin enviar notificaciones históricas. El servicio solo lee el índice del álbum y los metadatos de Firestore, no lee fotos ni sobres.
5. En cada teléfono, cerrar Pollitos completamente y volver a abrir (para que se active el service worker nuevo), entrar con su cuenta y tocar Notificaciones al pie. Activar voluntariamente; probar con Enviar aviso de prueba. El aviso llega en el siguiente ciclo del servicio, aproximadamente 15 minutos; las notificaciones en primer plano aparecen como aviso de la interfaz. Android también debe permitirlas a Chrome/Pollitos.

## Comportamiento y límites

- Las notificaciones de actividad se detectan por consulta periódica; no son instantáneas. Las huellitas que se agregan y quitan entre consultas pueden no detectarse. D1 se activa cuando se crea la pregunta en el diario (el diario actual crea la siguiente al consultarlo, no a medianoche por sí solo).
- Horarios de Ciudad de México: buenos días 08:00, buenas noches 22:00, recordatorio 19:00 si no hay respuesta, mes/aniversario el día 1 a partir de 13:30, mensajes románticos dos tardes variables por semana. Inactividad: una vez al superar tres días sin abrir la app en los dispositivos registrados. Los activadores de Apps Script no garantizan minuto exacto.
- Silencio y tipos elegidos por teléfono; los avisos omitidos en silencio no se acumulan. El aniversario sustituye al aviso mensual en junio. No se solicita permiso sin pulsar Activar. El cierre de sesión elimina el registro del teléfono. El índice de fotos se compara por identificadores y huellitas; el estado de comparación permanece en las propiedades del proyecto privado de avisos.
- FCM es gratuito; Apps Script y Firestore están sujetos a cuotas. El sistema no requiere Cloud Functions ni una clave privada de cuenta de servicio en GitHub. La entrega real debe probarse en ambos teléfonos y no está garantizada por el sistema operativo.
- Para apagar el servicio, eliminar su activador en Apps Script; para apagar un teléfono, usar Desactivar en este teléfono. No borrar las fotos ni los datos del diario.
