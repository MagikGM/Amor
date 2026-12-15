# ♥ Pollitos ♥

Un rinconcito para Marcos y Fany con una pregunta diaria, un álbum privado y boletitos para elegir una cita. La versión de GitHub Pages usa Firebase para las cuentas, el diario y las citas, y Google Drive para el álbum. La versión local se puede probar con Node.js y SQLite. El proyecto funciona sin instalar paquetes de npm.

## Diario en GitHub Pages

La página usa los dos perfiles de Google registrados en `miembros`. Publica el contenido de `firestore.rules` en la pestaña Reglas de Firestore. Marcos puede empezar el diario desde su cuenta en la fecha que elija. Los sobres de prueba del calendario anterior se consultan por fecha después del estreno.

## Conectar el álbum de Google Drive

1. Con la cuenta propietaria de la carpeta **Álbum de Marcos y Fany**, crea un proyecto en [Google Apps Script](https://script.google.com/). Copia `scripts/Album.gs` en el archivo de código y guarda.
2. En **Implementar → Nueva implementación**, elige **Aplicación web**. Selecciona **Ejecutar como yo** y acceso para **Cualquier persona**. Acepta los permisos para trabajar con Drive y consultar Firebase. Las operaciones de lectura y escritura requieren un token del proyecto `para-fany` y un perfil autorizado en `miembros`.
3. Copia la URL terminada en `/exec` en `window.FANY_ALBUM_URL` dentro de `docs/config.js` y publica el cambio en GitHub Pages. Mantén el acceso general de la carpeta en **Restringido**. El servicio utiliza la carpeta con ese nombre o la crea en el primer acceso autorizado.
4. Entra como Marcos, sube una foto y ábrela en el álbum. Desde la cuenta de Fany también debe verse. Las dos huellitas la sitúan en **Las que elegimos los dos**. Desde una cita completada, **Foto de la cita** permite asociar una imagen o abrir la que ya existe.
5. Para actualizar el script, guarda el código y crea una nueva versión en **Administrar implementaciones** sobre la misma implementación.
6. La conexión HTTP v2 usa solicitudes POST con `text/plain`, sin iframe. Después de publicar la nueva versión, abre `/exec` en incógnito: debe mostrar `Álbum de Pollitos · conexión HTTP v2 lista`. Si ves el mensaje anterior, la implementación aún apunta a la versión antigua. La autenticación sigue siendo obligatoria en cada operación de datos.

El navegador guarda en Drive una copia WebP de hasta 1600 px y una miniatura de hasta 320 px. El álbum carga hasta doce miniaturas por página y pide la foto grande al abrirla. El archivo privado `pollitos-indice.json` dentro de la carpeta relaciona las imágenes, títulos y huellitas. Conserva la carpeta completa al hacer una copia de seguridad.

## Abrir en Windows

1. Descomprime todo el ZIP en una carpeta y ábrela en VS Code.
2. Usa Node.js 24 LTS o posterior. Comprueba la versión con `node --version`.
3. Abre una terminal en la carpeta que contiene `server.mjs` y ejecuta una vez:

   ```powershell
   node server.mjs --setup
   ```

   Se crean exactamente dos cuentas, Marcos y Fany. Cada una recibe una contraseña aleatoria diferente. Copia las claves que aparecen en **tu terminal** y entrega a Fany únicamente la suya. El comando conserva cualquier instalación existente y se detiene si las cuentas ya existen.
4. Inicia la página:

   ```powershell
   node server.mjs
   ```

5. Abre **http://localhost:3000** y pulsa **Entrar**. Puedes probar la segunda cuenta en otra ventana privada. Para volver otro día, repite únicamente los pasos 4 y 5. Con doble clic en `docs/index.html` se puede revisar la portada sin iniciar el servidor.

## Cómo funciona

- **Contador.** El inicio está fijado al 1 de junio de 2026 a las 13:30, hora de Ciudad de México. La portada muestra el tiempo transcurrido y lo actualiza cada segundo.
- **Diario.** Marcos abre la primera pregunta con «Empezar nuestro diario». Una tarjeta espera los dos sobres. La siguiente se abre a partir de la siguiente medianoche de Ciudad de México después del último sobre, cuando se consulta el diario. El banco de 216 preguntas se recorre por rondas sin repetir. El texto de las preguntas está en `docs/preguntas.mjs`.
- **Sobres.** Cada cuenta registra una sola respuesta por pregunta. El servidor devuelve a cada persona su propio texto y la existencia del otro sobre. Entrega ambos textos cuando las dos personas han respondido. «Prefiero pasarla» guarda esa decisión como respuesta. El diario comprueba periódicamente si llegó el otro sobre.
- **Citas.** Cada uno puede agregar boletos. El michi elige un plan pendiente y «Ya fuimos» lo marca para ambos. Una cita completada admite un recuerdo asociado.
- **Álbum.** Sube una foto desde el celular o la computadora. La página la reduce antes de guardarla. Cada persona puede dejar o quitar su huellita y ver la selección común.
- **Datos.** SQLite guarda las respuestas, las fotos, las sesiones y el hash de cada contraseña con su propia sal. Los archivos reales se almacenan en la carpeta privada `data/`, excluida de Git. Los archivos estáticos están en `docs/`. El servidor comprueba la identidad de cada solicitud y obtiene el autor de su sesión. Las sesiones caducan a los siete días. Cerrar sesión revoca el acceso de esa sesión.

## Alojamiento alternativo para la versión Node.js

Para compartirlo entre celulares se requiere una instancia común del servidor. GitHub Pages sirve la interfaz estática de `docs/`. El servidor y su base de datos se alojan por separado.

1. Crea o selecciona un repositorio y sube el código, incluida la carpeta `docs/` y el archivo `.gitignore`. Mantén la base de datos y las claves fuera del repositorio. Si usas la carga manual del navegador, sube exclusivamente los archivos del ZIP original.
2. En un alojamiento compatible con Node 24 y **disco persistente**, configura `DATA_DIR` con una ruta en el disco persistente, `HOST=0.0.0.0` y el puerto que indique el proveedor. Usa una sola instancia con ese disco. Para conservar datos existentes, detén el servidor local y copia la carpeta de datos completa a ese disco antes de iniciarlo. Para una instalación nueva, ejecuta la preparación una vez en una terminal privada del alojamiento. El comando de arranque es `node server.mjs`.
3. Sirve el backend por HTTPS. En `docs/config.js`, pon la dirección pública del backend en `window.FANY_API`, por ejemplo `"https://api.tu-dominio.com"`, sin añadir `/api`.
4. Configura en el backend `FRONTEND_ORIGIN=https://TU-USUARIO.github.io` (solo el origen, sin la ruta del repositorio). Si usas un dominio propio, escribe ese origen HTTPS.
5. En **Settings → Pages**, elige publicar desde una rama, selecciona la rama con la plantilla y la carpeta **/docs**. Abre la dirección de Pages e inicia sesión con las cuentas del servidor.
6. También puedes servir todo desde el mismo servidor HTTPS. Deja `window.FANY_API` vacío en ese caso.

La portada y el banco de preguntas del código son visibles en un repositorio público. La elección futura, los datos de las cuentas, las fotos, los textos y los boletos que agreguen se conservan en el servidor. Quien administra ese servidor y sus copias de seguridad tiene acceso a los datos. Para respaldarlo, detén el proceso y copia todo el directorio indicado por `DATA_DIR`.

## Archivos para seguir editando

| Archivo | Contenido |
| --- | --- |
| docs/index.html | Portada, navegación y acceso |
| docs/style.css | Colores, tipografía y diseño móvil |
| docs/cats.js | Dibujos originales de los gatitos |
| docs/app.js | Contador y acciones de la página |
| docs/config.js | Dirección pública del backend y URL del álbum |
| docs/drive-connection.js | Comunicación HTTPS autenticada con Apps Script |
| questions.mjs | Banco de preguntas |
| server.mjs | Cuentas, sesiones y datos privados |


## Comprobación final antes de compartir

- Abrir la portada y las tres secciones en celular; diario rosa, álbum morado y citas amarillo, con la portada original.
- Desde las dos cuentas autorizadas, comprobar que el diario oculte el otro sobre hasta que ambos hayan contestado. Usar una pregunta real solo si desean iniciar el diario: la respuesta queda guardada.
- Comprobar que un boleto agregado en una cuenta aparezca en la otra, elegirlo y verificar la sincronización de una cita completada.
- Subir una foto de prueba, abrirla desde ambas cuentas y comprobar que las dos huellitas la incluyan en la selección común.
- Verificar que una cuenta no autorizada no pueda acceder y que la carpeta de Drive siga restringida. No publicar fotos, respuestas ni credenciales en GitHub.

## Instalar Pollitos como aplicación (PWA)

En Android, abre `https://magikgm.github.io/Amor/` con Chrome y utiliza **Instalar Pollitos** en el menú ☰ si aparece, o el menú ⋮ → **Instalar aplicación** / **Añadir a pantalla de inicio**. Abre el icono de Pollitos. En iPhone, abre la misma URL en Safari y usa Compartir → Añadir a pantalla de inicio. La app conserva los servicios y las cuentas de la web; puede solicitar que vuelvas a iniciar sesión. No requiere APK ni tienda. La pantalla sin conexión no guarda fotos, sobres, tokens ni otros datos privados en Cache Storage. Para usar los apartados se requiere internet. Las notificaciones push requieren terminar la configuración descrita en `scripts/NOTIFICACIONES.md`; la clave pública VAPID ya está configurada y los permisos se solicitan únicamente cuando el usuario activa los avisos.

Archivos de la PWA: `docs/manifest.webmanifest`, `docs/pwa.js`, `docs/sw.js`, `docs/offline.html` y `docs/icons/`. La ruta relativa del manifiesto conserva el alcance `/Amor/` de GitHub Pages. Para comprobar la instalación en Chrome, revisa DevTools → Application → Manifest y Service Workers, y realiza una prueba real en Android.

## Notificaciones de Pollitos

Se preparó el cliente FCM y un servicio privado de Apps Script. Ver [configuración y pruebas](scripts/NOTIFICACIONES.md). No publicar ni copiar credenciales privadas al repositorio. Los avisos no contienen respuestas, títulos de fotos ni otros textos privados.

## Portada interactiva y menú

El menú ☰ se abre desde la izquierda e incluye cuenta, notificaciones e instalación. Inicio permite compartir ocho estados de ánimo, visibles solo para los dos y mostrados durante el día de Ciudad de México; se pueden cambiar o retirar. Los cuatro mimos se sincronizan en tiempo real, con animación y límite de un envío por minuto. Solo se muestra el último recibido durante 24 horas, sin historial. Publicar las reglas actualizadas para activar esta función. Para avisos push opcionales de mimos, seguir la sección H1 de [NOTIFICACIONES.md](scripts/NOTIFICACIONES.md). La versión local Node no incluye este rincón de Firebase.

### Actualizaciones de la PWA

La versión 2.0.1 mueve el botón ☰ a la izquierda y evita reutilizar HTML antiguo desde la caché HTTP. Los archivos CSS y JavaScript de entrada usan el parámetro de versión; los módulos dinámicos heredan la versión de la página. En futuras publicaciones que modifiquen recursos, incrementar la versión en la etiqueta meta y los enlaces CSS/JS de `docs/index.html` y el texto del menú. El service worker comprueba los cambios al abrir o volver a la app y no almacena datos privados. Si un teléfono conserva una portada anterior, abrir `https://magikgm.github.io/Amor/?actualizar=201` en el navegador y cerrar y volver a abrir Pollitos. Desde esta versión también se puede usar ☰ → Buscar actualización. No se borra el almacenamiento del sitio ni se revocan suscripciones. No se fuerza una recarga mientras el usuario está escribiendo.

## Juegos y dibujitos (2.1.0)

Publicar el archivo completo `firestore.rules` actualizado. En Juegos están únicamente ¿Quién es más probable que…?, ¿Qué prefieres? (30 preguntas por juego, rondas compartidas, respuestas inmutables y ocultas hasta votar; cualquiera avanza cuando los dos contestaron) y Dibujitos (lienzo táctil, colores, grosor, goma blanca, deshacer y limpiar). El último dibujo enviado por cada persona se guarda en Firestore como JPEG con tamaño limitado, se sincroniza en la sección y el recibido aparece en Inicio. El dibujo anterior se reemplaza al enviar otro; no hay historial ni widget nativo de Android. No se envían nuevas notificaciones push de juegos o dibujos en esta versión, ni se necesita modificar Apps Script. Probar con ambas cuentas y confirmar que una cuenta ajena no puede leer datos. Los juegos compartidos requieren la versión publicada con Firebase.

### Estudio de dibujo (2.2.0)

Dibujitos aparece primero en Juegos y en Inicio por encima de los ánimos; el botón de Inicio lleva directamente al editor. Lienzo cuadrado de 640 × 640, pluma, marcador, lápiz, granulado, acuarela, aerosol, goma real y cuentagotas. Color libre con selector, HEX/RGB, 20 muestras, recientes, fondo del papel, grosor, opacidad, deshacer/rehacer (hasta 14 estados), exportación PNG local y borrador en memoria al navegar dentro de la misma página. Las texturas se renderizan en una capa temporal y la opacidad se aplica al terminar el trazo. Se mantiene el mismo formato JPEG de Firestore y límite de 350000 caracteres, con compresión adaptativa. No se cambian reglas ni Apps Script. El último dibujo antiguo rectangular se sigue mostrando completo en el marco cuadrado. El borrador no sobrevive al recargar o cerrar la app; guardar PNG para conservar una copia local.

## Dibujitos 2.3.0

Publicar reglas nuevas de Firestore. Galería compartida con autor, fecha y hora, cinco reacciones (una por persona y dibujo). Los últimos dibujos de versiones anteriores se archivan al abrir la galería o al siguiente envío de su autor, verificando que sean copias exactas. Bocetos privados en IndexedDB del dispositivo y cuenta, conservan tinta transparente y fondo; no sincronizan entre dispositivos. Inicio solo muestra el último dibujo recibido que no se haya marcado visto en ese dispositivo. Editor compacto, iconos SVG propios y transiciones que respetan preferencias de movimiento. No se cambia Apps Script; los iconos de notificaciones del sistema siguen dependiendo de Android/iOS.

## Eliminar dibujos publicados (2.4.2)
Publicar el archivo completo `firestore.rules` actualizado en Firebase Console → Firestore Database → Reglas. En Juegos → Dibujitos → Galería, cada integrante puede eliminar únicamente sus propios dibujos, previa confirmación. La eliminación es compartida y, si corresponde al último dibujo enviado, también retira su aviso de Inicio en una sola transacción. Los bocetos y las copias descargadas no se eliminan. No es necesario modificar Google Apps Script.

## Nuestro mundito · 2.5.0 (primera versión)
Publicar el archivo completo firestore.rules en Firebase antes de abrir Mundo. El juego usa una cartera compartida de dinero virtual (sin pagos reales), $100 iniciales, una casita gratuita y 52 compras de $1 a $1,000,000. Las compras y recompensas se validan mediante transacciones y reglas, sin escrituras libres de saldo. Hay seis zonas desbloqueables, decoración por zona, objetos posicionables con toque o flechas y tintes reutilizables. Regalo compartido cada 20 horas ($250; árbol +$200, aurora +$1,200), cuidado cada cuatro horas ($75), $150 por ronda de pareja y $350 por pregunta diaria respondida por ambos. Las recompensas de ronda o pregunta se cobran antes de avanzar. Diez logros iniciales de actividad y compra; no hay penalización por no entrar. La galería y los datos previos se conservan. El diario pasa de 216 a 516 preguntas; los juegos existentes amplían su banco. Los artículos son únicos por diseño. Pendiente: nuevos tipos de minijuegos, sistema avanzado de necesidades, arrastre táctil, más variantes y notificaciones del mundo; no modificar Apps Script todavía. Probar reglas con ambas cuentas, compras simultáneas, doble cobro, saldo insuficiente y sincronización de objetos.

### Mundo 2.5.1
Memoria de frutas y Cosecha rápida: $220 y $180 respectivamente, cada 30 minutos por juego y cartera; los resultados se comprueban en el navegador y las reglas limitan el importe y frecuencia, no prueban el resultado de la partida. Arrastre táctil y con ratón, aurora ambiental y mascota animada. Botón de recompensa en los juegos compartidos y pregunta actual. W1–W4: actualizar el Apps Script de avisos privado y habilitar las preferencias; ver `scripts/NOTIFICACIONES.md`. Publicar las reglas completas, que incluyen una migración de la primera cartera. Los premios de logros cuentan partidas individuales y rondas de pareja cobradas.

### 2.5.2
Se conserva la pregunta de las rondas antiguas aunque su número supere 30; las rondas nuevas usan el banco ampliado. Antes de avanzar, se intenta cobrar automáticamente la recompensa pendiente (sin cobrar dos veces ni impedir jugar si no se ha estrenado el mundo). También quedan los botones de cobro manual. Volver a publicar reglas completas.

## Nuestro mundito 2.6.0
Escena a tamaño de pantalla con HUD de moneda SVG (tres colores por dispositivo), cuatro barras independientes, bandejas ilustradas, búsqueda y paginación. 769 artículos comprables: 598 muebles/decoraciones (incluyen 16 colecciones de color y motivo), 2 exclusivos, 11 zonas comprables, 24 disfraces, 48 accesorios, 22 paredes, 21 suelos, 21 techos y 22 tintes. Conserva IDs, cartera, compras y posiciones de 2.5.2. Gato sin disfraz al empezar; lichi, aguacate y carambola disponibles en el ropero. Los muebles quedan fijos hasta pulsar Mover, y Guardar confirma la posición; Cancelar descarta la vista previa. Comida baja en 12 h, sueño 16 h, diversión 10 h, higiene 20 h; cada cuidado recupera su barra y se valida en una transacción (comida $5, higiene $3, gratis si no hay saldo; jugar +$35, dormir gratis). No hay muerte ni pérdidas por ausentarse. Publicar firestore.rules completas; actualizar Avisos.gs privado para recordatorios del gato. Revisar en ambos teléfonos las compras, cuidados, vestuario y posición. Los 769 son artículos de catálogo, no 769 modelos geométricos exclusivos.

## Mundo 2.7.0
Siete comidas (5–250 monedas; 12–36 horas de saciedad), experiencia calculada de partidas, cuidados y compras; crecimiento en tres tamaños, 20 unidades por modelo normal de mueble con IDs independientes y posición/color separados; uso de cama, baño, juguetes y cocina desde el objeto (respeta los tiempos de cuidado). Tres minijuegos: secuencia, puzzle y fruticuentas, comparten recompensa de $260 cada 30 minutos. Reto recurrente de 8 partidas y 8 cuidados, $2200, mínimo 7 días entre cobros; tema visual según mes; 5 logros adicionales. No se reinician datos. Publicar reglas completas antes de probar; el resultado de los juegos individuales sigue siendo validado por el cliente y el importe/frecuencia por reglas.

### 2.7.1
Medallas coleccionables: una por cada mes en el que se cobra el reto (mes UTC validado por reglas), sin duplicar. La mascota se acerca visualmente al mueble durante el uso. Avisos W1 consideran la duración del alimento; W4 incluye el reto cobrado. Actualizar Código.gs del proyecto privado de avisos si se usan notificaciones. Los eventos son retos recurrentes con tema y medalla mensual, no campañas con contenido exclusivo por fecha. Si el cliente cruza el cambio de mes durante el guardado, reintentar el cobro.

## Mundo 2.8.0
Voz en primera persona plural. Nuevo documento `mundo/cuidados`, inicialización única con 75% y tres croquetas/tres aguas; no modifica cartera ni ropa. Cinco reservas independientes: comida y agua 8h, diversión e higiene 12h, sueño 18h despierto / 6h de recuperación desde cero. Compra de comida independiente del consumo; cada alimento restaura 2–75%, bebidas 25–55%, baño 40%. Se requiere una cama colocada para dormir. Las partidas y preguntas cobradas recuperan 8% de diversión. Seis minijuegos aleatorios con progreso compartido; premio 30+12×min(nivel,60), máximo $750 por nivel, 10 segundos mínimos entre cobros. La victoria se verifica en el cliente, reglas limitan avance e importe. Publicar reglas completas y actualizar Avisos.gs. Los dibujos y el resto de la página no se reinician. El nivel de mascota previo se conserva.

## 2.9.0 — primera partida y economía lenta
Cartera nueva $0, regalo $25 cada 20 horas, minijuegos $7–$85 por nivel, juegos de pareja $12, diario $25, reto semanal $100, logros reducidos. Croquetas $4, agua $3, baño $5 (gratuito si no alcanza). XP = 5 por partida cobrada + 1 por cuidado, sin XP de compras; nivel = 1 + raíz cuadrada entera de XP/120. Inventario con categorías y equipamiento por zona, tienda sin buscador. Marcos puede abrir la cartera y desplegar Herramientas de prueba para un único reinicio irreversible, con doble confirmación. Cerrar los demás dispositivos; el lote borra solamente mundo/cartera, mundo/mascota, mundo/cuidados y documentos de mundoObjetos/mundoHabitaciones; marcador mundo/reinicio impide repetirlo. No borra diario, citas, álbum, dibujos ni respuestas de pareja. El límite es 450 objetos y habitaciones. Publicar reglas antes de usar. Si hay problemas, usar la consola administrativa y eliminar solo esos documentos/colecciones; no eliminar el resto del proyecto. No es necesario actualizar Avisos.gs.

### 2.9.1
Premios con estados disponible/pendiente/cobrado, barras de objetivos, cuenta regresiva del regalo (20 h) y reto (7 días), contador de premios listos, pestañas de logros, nivel y medallas. Lecturas de respuestas respetan privacidad: los juegos de pareja solo consultan la respuesta ajena después de registrar la propia. Los minijuegos muestran avance y espera de 10 s entre cobros; diario y rondas reflejan cobro compartido. No cambian economía, datos ni reglas de Firebase.

### 2.9.2
La tienda agrupa los artículos por familia de mueble y accesorios con el número de variantes. Las barras de categorías conservan su desplazamiento y selección. Se mantiene el anclaje del gato y los muebles al pulsar; transiciones de habitación y contenido, ilustraciones de frutas y celebración de monedas en minijuegos. Se cobra automáticamente un nivel nuevo cuando la cartera lo permite; se avanza después de confirmar el cobro. Se puede elegir cualquier nivel desbloqueado, y repetir los cobrados como práctica sin duplicar recompensas. No cambian las reglas, la economía ni el progreso.

### 2.9.4
Sin intervalo mínimo entre cobros de minijuegos progresivos. Se mantienen la transacción de cartera, la validación del siguiente nivel, el importe exacto y la prevención de cobros duplicados. El regalo y el reto conservan sus tiempos de espera. Publicar las reglas completas actualizadas; no se requiere cambiar Avisos.gs.

### 2.9.5
El reinicio único de prueba también elimina los documentos de control `juegos/probable` y `juegos/prefieres` dentro del mismo lote. Ambos vuelven a la primera ronda al empezar; las respuestas históricas de las rondas abandonadas permanecen en Firestore pero no se muestran ni se reutilizan (las nuevas rondas tienen IDs nuevos). Los seis minijuegos ya se reinician al borrar la cartera y sus niveles. El diario, dibujos, álbum y citas se conservan. El marcador sigue limitando el reinicio a una única vez por Marcos. Publicar reglas completas antes de usarlo.

### 2.9.6
Los seis minijuegos siguen el nivel actual sin selector ni modo práctica. Controles SVG de jugar, reiniciar partida y volver al mundo, vista previa ilustrada y HUD compacto. Ciclo compartido de siete días desde el primer cobro de la tanda; para carteras anteriores, se toma el último cobro previo como inicio de la primera tanda. Al vencer, todos los niveles efectivos vuelven a 1; el primer cobro de la nueva tanda guarda el nuevo ciclo. No se reinicia dinero, experiencia acumulada, cuidados, logros ni juegos de pareja. Se conservan cobro automático, animación y avance. Publicar reglas actualizadas.

### 3.0.0
Nueve juegos nuevos de inspiración arcade con ilustraciones SVG originales: Conecta, Salto a las nubes, Lluvia de frutas, Gato volador, Colinas, Vóley de playa, Rodando, Caída libre y Color Tap. Los 15 minijuegos comparten la cartera, premios por nivel y ciclo de siete días; no hay cobro duplicado dentro de la tanda. Controles táctiles y teclado en los juegos de acción. Se puede nombrar a la mascota, con un nombre compartido de hasta 20 caracteres. Después de tres comidas iguales consecutivas hay que alternar un alimento sólido. Una necesidad pendiente aparece 30 minutos después de comer en la zona de alimentación; recogerla recupera 10% de higiene y registra un cuidado. Solo hay una necesidad pendiente a la vez. No se altera el precio de los alimentos. Publicar las reglas completas; no requiere actualizar Avisos.gs. El resto de las ideas (jardinería, clima, muebles con funciones nuevas y misiones variadas) no forma parte de esta entrega.

### 3.1.0
Seis juegos de acción sin final por nivel (nubes, frutas, vuelo, colinas, rodando y caída). La puntuación genera monedas sin límite de diseño; dos por punto, excepto Colinas, donde se suman monedas recogidas y bonos de distancia. Cobro al perder o pulsar terminar, con un recibo por partida/perfil y contador de monedas sin cubrir el tablero. Salir antes del cobro descarta la partida activa. Niveles restantes: 5 + 2 por nivel; vóley: 20 + 8 por nivel. Límite técnico de cartera: enteros seguros de JavaScript. Las reglas validan el importe y secuencia, pero no simulan la partida en servidor. HUD de altura fija, piezas persistentes, fruta objetivo variable. Publicar reglas actualizadas.

### 3.1.1
Renovación visual del catálogo existente: materiales SVG con acabados de tela, madera, cerámica, metal, colecciones de océano, bosque, medianoche, oro, cristal y galaxia. Nebulosas en movimiento dentro del material, reflejos y destellos animados; más detalles de cada modelo, invernadero y carrusel diferenciados, efectos del árbol y aurora. Los mismos materiales se usan en tienda, inventario, muebles colocados y ropa equipada; las superficies equipadas tienen su acabado. No cambian IDs, precios, propiedad, reglas ni datos. Las animaciones SVG se desactivan si el dispositivo pide reducir movimiento.

### 3.2.0
Tienda por habitación y familia, ropa y accesorios se compran/equipan solo en Ropa. Inventario reservado a muebles y acabados; selector de habitaciones al tocar el nombre de zona, con compra de ampliaciones y visita a zonas propias. Sala es el nombre visible de la casa inicial, sin cambiar su ID. Siete nuevas zonas de pago, 32 modelos nuevos en ocho colecciones y bañera sencilla de $65 (1,033 entradas totales). Variantes y unidades compradas se conservan. Diversión abre cada uno de los quince minijuegos directamente. Para bañar se requiere una bañera propia y colocada; las camas y bañeras se muestran con su ilustración. Nueva textura/relieve de tarjetas en secciones generales. Publicar reglas completas actualizadas; no requiere Apps Script.

### 3.2.1
Corrección de compras: reglas de precio por familia, sin recorrer largas listas de identificadores ni calcular el precio dos veces. Se comprueban los 1,033 precios exactos y las unidades 1–20 de los muebles; se preservan saldo, propiedad y permisos. Diagnóstico del artículo y su identificador ante una compra rechazada. Auditoría local de JavaScript que reproduce las condiciones de compra: 17278 compras válidas, 70145 casos inválidos y 17102 IDs de muebles colocables. No sustituye una prueba de las reglas en el emulador o Firebase real. Publicar las reglas completas antes de usar 3.2.1.

### 3.3.0 — Nuestra vida
Nuevo apartado Vida: jardín compartido (una parcela, tres semillas, riego, maduración y caducidad a 48 h), venta de cosechas y tres recetas que añaden alimento a la despensa; retos de 24 h/7 días/30 días, cuatro colecciones de exploración, reto cooperativo de ambos perfiles, detalle con mensaje, récords de los seis juegos infinitos desde esta versión. Clima virtual determinista y fases de luz según hora de México; paseo visual autónomo y truco a partir de nivel 5. Medicina temporal $15 si dos necesidades se agotan; no reemplaza los cuidados. Camas y bañeras con beneficios según material, muebles de diversión +15% cada 30 min y accesos funcionales a las actividades. Publicar reglas completas. No hay todavía multijugador de acción en tiempo real, recetas de múltiples ingredientes, catálogo estacional temporal ni simulación persistente de movimiento; los retos son cooperativos asíncronos. No se reinician los datos existentes.

### 3.3.1 — entrega
Corazones juntos: tablero cooperativo sincronizado para ambos perfiles, 6 aciertos por persona y rondas de cinco minutos, sin premio económico adicional. Cuarta receta con tres frutas diferentes; jardín visible con estados de crecimiento y decoraciones del mes. Las colecciones desbloquean cuatro descubrimientos de cada categoría a 1, 3, 6 y 10 expediciones. La simulación del clima es virtual, no meteorología real. No hay compra de artículos temporales ni multijugador de física compartida; la primera actividad cooperativa sí sincroniza el avance en tiempo real. Publicar las reglas completas del último commit de reglas.

### 3.3.2 — Diario de una pregunta al día
Se revisaron 516 preguntas y se sustituyeron 83 de temática demasiado similar sin cambiar sus índices permanentes. El sorteo aleatorio sin reemplazo conserva el historial; al agotarlo comienza otro ciclo sin repetir la última. La primera visita de cualquiera de los dos abre la pregunta actual. Solo puede existir un turno nuevo por día de Ciudad de México. Los sobres se aceptan únicamente el día del turno, y el de la pareja se revela cuando ambos se entregan. Al cambiar de día el turno anterior queda cerrado, aunque esté incompleto; no se crean preguntas atrasadas. Se conservan los recuerdos y los sobres existentes. Las reglas mantienen la privacidad y validan el cambio diario y el historial. Actualizar las reglas y, opcionalmente, Avisos.gs para adaptar los recordatorios. No se requiere reiniciar el progreso.

### 3.3.5 · Revisión de estabilidad

Se retiran los botones redundantes de Inicio del encabezado y de los apartados: el logo vuelve a Inicio. Nuestro mundito conserva su salida porque usa pantalla completa. Los controles de los módulos conservan su propio estado de bloqueo; los temporizadores visuales evitan trabajo en segundo plano. Se unifican las versiones de importaciones locales y se distinguen las etiquetas de variantes del catálogo sin cambiar IDs, precios ni diseños. No requiere publicar reglas nuevas ni Apps Script.

Verificación reproducible: con Node.js 22.13+ ejecutar `node scripts/verificar.mjs` desde la raíz. Comprueba sintaxis, referencias de archivos y versiones, preguntas sin duplicados, precios del catálogo contra las reglas y los iconos. Las pruebas no sustituyen las pruebas con dos cuentas reales y la publicación de Firestore/Drive/FCM.

### 3.3.6 · Navegación

Se recupera el botón Inicio del menú superior junto a Diario, Álbum, Citas, Juegos y Mundo. Se conserva el logo como acceso a Inicio y no se recupera el botón redundante dentro de los apartados.

### 3.3.7 · Diario sin vencimiento (mecánica SumOne)

**Publicar las reglas completas de `firestore.rules` antes de abrir el diario actualizado.** La primera entrada autenticada inicia una migración única al ciclo 2 (`turnosV2`): la numeración visible vuelve a Pregunta 1 y las pruebas anteriores quedan aisladas, en solo lectura. No es necesario borrar documentos de Firestore, ni se reinicia la cartera. El contador interno de recompensas continúa para evitar cobros duplicados. Si alguno había guardado una respuesta en el diario de prueba, permanece en la base anterior, pero ya no aparece en el diario nuevo.

La pregunta pendiente no caduca y solo se puede entregar una respuesta real por persona. La siguiente se abre cuando los dos contestaron y se alcanzó el siguiente día de Ciudad de México (00:00); si completan una pregunta antigua, pueden recibir la siguiente en ese momento, sin acumular días perdidos. El servidor de reglas comprueba la fecha y ambos comprobantes. El cliente usa una transacción para impedir que dos teléfonos creen preguntas distintas. Los sobres permanecen privados hasta que ambos respondan.

Actualizar `scripts/Avisos.gs` en el proyecto privado de notificaciones y guardar, conservando el activador de 15 minutos. D1 puede avisar que la siguiente pregunta está disponible mientras la app está cerrada; se crea al entrar al diario. No modificar el proyecto del álbum. Ejecutar `node scripts/verificar.mjs` para las pruebas locales de avance, fechas y migración. No hace falta eliminar ninguna colección.

### 3.3.8 · Compras y cuidados

Publicar el archivo completo `firestore.rules` en Firebase. Las validaciones de cartera se separan por el campo modificado para no evaluar precios de muebles o recompensas en compras de comida. Una entrada de despensa ausente equivale a cero unidades; las compras, consumo y recetas conservan el resto de existencias y el saldo se modifica en una transacción. No borrar documentos ni reiniciar el mundo. No requiere cambios en Apps Script. Las reglas mantienen la autenticación de los dos perfiles y los controles de importe, stock, recompensas y transacciones. Pruebas reproducibles de cliente: `node scripts/verificar-cuidados.mjs`. Las pruebas con reglas reales requieren el emulador de Firestore o una sesión autorizada.

### 3.3.9 · Colinas equilibrado

Publicar las reglas completas de Firestore. Colinas mantiene su recorrido infinito, grupos de 3–5 monedas de valor fijo, y su economía es independiente de la dificultad: recompensa = mínimo entre segundos de conducción activa / 4 redondeados hacia abajo y metros recorridos / 50 (redondeados hacia abajo) + monedas recogidas / 3 (redondeadas hacia abajo). Máximo sostenido de $15 virtuales por minuto, sin tope por partida. Se registra una sesión por jugador y el servidor verifica que haya transcurrido el tiempo mínimo de la recompensa; la secuencia de cobros evita duplicados. No se altera el saldo existente, las compras ni los demás minijuegos. No requiere Apps Script.

### 3.4.0 · Solo nosotros y recuerdos

Dibujos recientes de ambos en Inicio, debajo del saludo y contador. Nuevo apartado Solo nosotros (Dibujitos, Quién es más probable, Qué prefieres); Juegos conserva únicamente minijuegos. Diario con pestañas, búsqueda entre recuerdos cargados, paginación y respuestas visibles al elegir una pregunta. Las rondas de pareja se archivan en la misma transacción que abre la siguiente, conservando número, fecha y versión del banco; las respuestas se leen de sus documentos originales y siguen protegidas hasta que ambos contesten. Las rondas anteriores a esta versión que ya fueron sustituidas no tienen fichas de pregunta y no se pueden asociar con certeza desde el cliente. La ronda actual sí se conserva al avanzar. Publicar reglas completas antes de usar la nueva navegación de rondas. No borrar datos ni reiniciar el diario.
