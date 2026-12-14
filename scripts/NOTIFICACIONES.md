# Activar notificaciones de Pollitos

## Selección acordada

D1–D4 (diario), A1–A3 (álbum), C1 (nuevo boletito), E1–E6 (especiales). C2, C3 y C4 quedan excluidas del cliente y del servicio. Marcos recibe «pollito» y se refiere a Fany como «pollita»; Fany recibe «pollita» y se refiere a Marcos como «pollito». No se incluyen textos privados de los apartados.

## Configuración (una vez, propietario)

1. Firebase Console → proyecto **para-fany** → Configuración del proyecto → Cloud Messaging → Configuración web / certificados Web Push. La clave pública VAPID ya está configurada en `docs/config.js`; no hace falta volver a generarla. No pegar claves privadas ni credenciales de cuentas de servicio en GitHub.
2. Publicar el archivo completo `firestore.rules` desde Firestore Database → Reglas. No modificar las reglas del diario ni hacer públicos los datos.
3. En Google Cloud, comprobar que Cloud Firestore API y Firebase Cloud Messaging API (HTTP v1) estén habilitadas en **para-fany**. Crear un proyecto NUEVO de Apps Script con la misma cuenta propietaria de Drive y con acceso IAM al proyecto Firebase. No sustituir Album.gs ni desplegar este proyecto como aplicación web. En Configuración del proyecto, vincular el proyecto estándar de Google Cloud `para-fany` con su número de proyecto; configurar consentimiento OAuth si Google lo solicita. La cuenta ejecutora debe poder leer Firestore y enviar FCM (roles adecuados de IAM, por ejemplo Cloud Datastore Viewer y Firebase Cloud Messaging API Admin). No conceder esos roles a usuarios externos.
4. Copiar `Avisos.gs` al código del proyecto nuevo. Mostrar el manifiesto appsscript.json desde Configuración y copiar `Avisos.appsscript.json`. Guardar. Ejecutar `instalarAvisos` desde el editor y aceptar los permisos. No implementar públicamente. Verificar que existe un activador de tiempo para `revisarAvisos` cada 15 minutos. La primera ejecución toma una referencia del estado actual sin enviar notificaciones históricas. El servicio solo lee el índice del álbum y los metadatos de Firestore, no lee fotos ni sobres.
5. En cada teléfono, cerrar Pollitos completamente y volver a abrir (para que se active el service worker nuevo), entrar con su cuenta y abrir el menú ☰ y tocar Notificaciones. Activar voluntariamente; probar con Enviar aviso de prueba. El aviso llega en el siguiente ciclo del servicio, aproximadamente 15 minutos; las notificaciones en primer plano aparecen como aviso de la interfaz. Android también debe permitirlas a Chrome/Pollitos.

## Comportamiento y límites

- Las notificaciones de actividad se detectan por consulta periódica; no son instantáneas. Las huellitas que se agregan y quitan entre consultas pueden no detectarse. Desde 3.3.7, D1 avisa cuando existe una pregunta nueva o cuando ambos respondieron y ya pasó el día de entrega de la anterior. Al abrir el diario se materializa la siguiente pregunta; no se acumulan. D2 y D4 siguen funcionando aunque la pregunta tenga varios días. Actualiza Avisos.gs en el proyecto privado sin duplicar el activador.
- Horarios de Ciudad de México: buenos días alrededor de las 09:00 y buenas noches alrededor de las 23:00, cada uno en 3 o 4 días variables de lunes a domingo por perfil. Recordatorio alrededor de las 19:00, solo si falta responder y en 3 o 4 días por semana. Mes/aniversario el día 1 a partir de 13:30; mensajes románticos dos tardes variables por semana. Los horarios tienen variación de minutos y el activador puede añadir retraso. Inactividad: una sola invitación tras 24 horas sin actividad registrada en los dispositivos con avisos activados, entre 10:00 y 20:00, si hay un teléfono que la permite. Se vuelve a habilitar tras regresar. Los avisos por actividad real no se someten al sorteo semanal.
- Silencio y tipos elegidos por teléfono; los avisos omitidos en silencio no se acumulan. El aniversario sustituye al aviso mensual en junio. No se solicita permiso sin pulsar Activar. El cierre de sesión elimina el registro del teléfono. El índice de fotos se compara por identificadores y huellitas; el estado de comparación permanece en las propiedades del proyecto privado de avisos.
- FCM es gratuito; Apps Script y Firestore están sujetos a cuotas. El sistema no requiere Cloud Functions ni una clave privada de cuenta de servicio en GitHub. La entrega real debe probarse en ambos teléfonos y no está garantizada por el sistema operativo.
- Para apagar el servicio, eliminar su activador en Apps Script; para apagar un teléfono, usar Desactivar en este teléfono. No borrar las fotos ni los datos del diario.

## Mimos de la portada (H1)

Publicar las reglas nuevas de Firestore, que incorporan `animos` y `carinos`. Para recibir avisos de cariño con la app cerrada, actualizar el archivo `Código.gs` del proyecto privado de notificaciones con `Avisos.gs`, guardar y ejecutar `revisarAvisos` una vez para registrar el estado inicial de H1. No tocar el proyecto del álbum ni volver a crear el activador. Cada persona activa «Muestras de cariño de tu pareja» voluntariamente desde el menú. Los estados de ánimo no generan avisos push. Los mimos aparecen en tiempo real al abrir Inicio; el servicio push comprueba el último mimo por persona en cada ciclo de 15 minutos y respeta el horario de silencio.

## Nuestro mundito (W1–W4)
Publicar las reglas completas de Firebase. En el proyecto privado de **avisos**, reemplazar Código.gs con la nueva versión de `Avisos.gs`, guardar y ejecutar `revisarAvisos` una vez; no reinstalar el activador ni tocar el álbum. Los cuatro avisos nuevos son optativos por teléfono: mascota (una vez por ausencia de cuidados, tras 24 h o al estrenar), regalo disponible (máximo una vez al día a partir de las 17:00), compra nueva y logro cobrado (agrupados por ciclo de 15 min). Respetan el silencio. No se envían saldos. La primera lectura de una cartera registra una referencia sin mandar compras históricas.

### Gatito (2.6.0)
W1 pasa a avisar como máximo una vez al día entre 10:00 y 20:00 cuando alguna necesidad del gato está baja. Actualizar Código.gs del proyecto privado de avisos con el archivo Avisos.gs y ejecutar revisarAvisos. No modificar el álbum.
