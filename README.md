# Sonora
Plataforma web para escuchar y organizar música, desarrollada como proyecto del curso **CIT2308 Desarrollo Web** de la Universidad Diego Portales.

- **Repositorio:** https://github.com/facundoahumada-out/sonora
- **Página publicada:** https://sonora-music-udp.vercel.app
- **Servidor (API) publicado:** https://100-30-169-111.sslip.io
- **Versión publicada:** commit `01d25b4` de `master` (05-12-2026)
- **Registro de pruebas:** [PRUEBAS.md](PRUEBAS.md)
- **Integrantes:** Facundo Ahumada, Renato Saltzer, Máximo Bustamante.

## Funcionalidades
- **Búsqueda** por título, artista, álbum o género, con filtros por género y año.
- **Para ti, Tendencias y Novedades:** recomendaciones según los géneros que elegiste, lo más escuchado de la semana y lo más reciente.
- **Reproductor** siempre visible, con play/pausa, progreso, volumen, silencio, siguiente y anterior.
- **Cola** de reproducción: se pueden agregar, quitar y reordenar canciones.
- **Favoritos, playlists e historial** propios de cada usuario. Las playlists se pueden renombrar, eliminar y reordenar.
- **Perfil de artista** con biografía, canciones y álbumes.
- **Panel de artista** (para el rol Artista) y **panel de administración** (para el rol Administrador).
- **Aviso de cookies**, que pide permiso antes de recordar el volumen.

## Con qué está hecho
- **Página (frontend)**: [React](https://react.dev/), [Vite](https://vite.dev/), [TailwindCSS](https://tailwindcss.com/), [Lucide-react](https://lucide.dev/guide/packages/lucide-react) y [vanilla-cookieconsent](https://github.com/orestbida/cookieconsent).
- **Servidor (backend)**: Node.js, Express 5, MongoDB Atlas y [Mongoose](https://mongoosejs.com/).
- **Seguridad**: las contraseñas se guardan cifradas, cada sesión usa un *token* (una llave que entrega el servidor al iniciar sesión), cada usuario solo puede modificar lo suyo y el servidor solo acepta solicitudes de la página publicada.
- **Publicación**: la página está en Vercel y el servidor en AWS, con conexión segura (HTTPS).

## Cómo ejecutarlo
Se necesita Node.js 20.19 o superior, una base de datos MongoDB y una clave (`client_id`) de la [API de Jamendo](https://developer.jamendo.com/v3.0/tracks), de donde vienen las canciones.

1. Copia `backend/.env.example` como `backend/.env` y completa los valores:
    ```env
    MONGODB_URI=mongodb+srv://usuario:contraseña@cluster.mongodb.net
    JWT_SECRET=una_frase_secreta_larga
    JAMENDO_CLIENT_ID=tu_client_id
    PORT=3000
    FRONTEND_ORIGIN=http://localhost:5173
    ```
    `FRONTEND_ORIGIN` es la dirección de la página que tiene permiso para usar el servidor.

2. Copia `.env.example` (en la carpeta principal) como `.env`. `VITE_API_URL` es la dirección del servidor:
    ```env
    VITE_API_URL=http://localhost:3000
    ```

3. Inicia el servidor. La primera vez descarga el catálogo de Jamendo y crea los usuarios de prueba:
    ```bash
    cd backend && npm install && node server.js
    ```

4. Inicia la página, en otra terminal, desde la carpeta principal:
    ```bash
    npm install && npm run dev
    ```

> Si la página queda en blanco con `npm run dev`, desactiva el bloqueador de anuncios para `localhost`: algunos bloquean el archivo del aviso de cookies. En la página publicada no pasa.

### Cuentas de prueba
Todas usan la contraseña `sonora123`.

| Rol | Correo |
|---|---|
| Administrador | `admin@sonora.test` |
| Artista (representa a *Jonathan Dimmel*) | `artista@sonora.test` |
| Oyente | `oyente1@sonora.test` … `oyente500@sonora.test` |

### Publicación
- **Servidor (AWS):** para actualizarlo se ejecuta `git pull`, `npm install` en `backend/` y `pm2 restart sonora-api`. Su `.env` tiene `FRONTEND_ORIGIN=https://sonora-music-udp.vercel.app`.
- **Página (Vercel):** se actualiza sola con cada cambio que se sube a `master`, y usa `VITE_API_URL=https://100-30-169-111.sslip.io`.

## Rutas importantes de la API
La API es la forma en que la página se comunica con el servidor. Las rutas marcadas con **Sesión** solo funcionan con la sesión iniciada; si no, responden `401`. Las de un rol específico responden `403` a los demás.

| Método | Ruta | Quién puede usarla | Para qué |
|---|---|---|---|
| POST | `/register` · `/login` · `/logout` | Todos / con sesión | Crear cuenta, iniciar y cerrar sesión |
| GET | `/songs` · `/songs/trending` | Todos | Catálogo y tendencias de la semana |
| GET · POST · DELETE | `/user/likes` | Sesión | Favoritos |
| GET · POST | `/user/playlists` | Sesión | Ver y crear playlists |
| POST · PATCH · DELETE | `/user/playlists/add-song` · `/remove-song` · `/rename-playlist` · `/reorder` · `/delete-playlist` | Dueño de la playlist | Modificar una playlist |
| GET · POST | `/user/history` | Sesión | Ver el historial y registrar una escucha |
| GET | `/user/recommendations` | Sesión | Recomendaciones, con el motivo |
| GET · PATCH | `/artist/me` · `/artist/bio` | Artista | Panel y biografía del artista |
| GET · PATCH | `/admin/songs` · `/admin/users` · `/admin/songs/update` · `/admin/users/role` | Administrador | Gestionar canciones y roles |

En [PRUEBAS.md](PRUEBAS.md) está qué responde cada ruta con datos correctos e incorrectos.

## Decisiones
El desarrollo se basó principalmente en la documentación oficial de cada tecnología, y también en recursos públicos como proyectos y guías de referencia.

### Componentes
La página se divide en vistas (`src/pages`) y piezas reutilizables (`src/components`). La información que usan varias vistas a la vez, como los favoritos o las playlists, se guarda en un solo lugar (`App.jsx`) y desde ahí se reparte.
- [Thinking in React - React](https://react.dev/learn/thinking-in-react)
- [Sharing state between components - React](https://react.dev/learn/sharing-state-between-components)

### Reproductor
Hay **un solo reproductor** para toda la página, así la música no se corta al cambiar de sección.
- [Preserving and resetting state - React](https://react.dev/learn/preserving-and-resetting-state#same-component-at-the-same-position-preserves-state)
- [HTMLMediaElement - MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement)

### Datos y validación
Los datos se guardan con **Mongoose**, que define cómo debe ser cada tipo de dato (usuarios, canciones, playlists, favoritos, escuchas y artistas): qué campos son obligatorios, cuál es su largo máximo y qué valores se permiten.
Como cualquiera puede comunicarse con el servidor sin pasar por los formularios de la página, **el servidor revisa todos los datos de nuevo**. Si algo está mal, no guarda nada y responde un mensaje que explica qué corregir.
- [Schemas - Mongoose](https://mongoosejs.com/docs/guide.html)
- [Validation - Mongoose](https://mongoosejs.com/docs/validation.html)

### Sesión y permisos
Al iniciar sesión, el servidor entrega un *token* que la página envía en cada solicitud. El servidor sabe quién es el usuario **por ese token**, no por lo que diga la página, así que nadie puede hacerse pasar por otro. También comprueba que cada usuario solo modifique lo suyo, y que las funciones de artista y de administrador las usen solo esos roles. Al cerrar sesión, el token deja de servir.
Los artistas del catálogo vienen de Jamendo y no tienen cuenta en Sonora, por eso una cuenta con rol Artista se vincula a un artista por su nombre.
- [JSON Web Tokens - jwt.io](https://jwt.io/introduction)
- [Using middleware - Express](https://expressjs.com/en/guide/using-middleware.html)

### Géneros, historial y recomendaciones
Las canciones de Jamendo traen 91 etiquetas de género en inglés. Para que sea simple, se agrupan en los 10 géneros que el usuario elige al registrarse, con una tabla de equivalencias (`genres.js`).
Una canción entra al historial cuando se escucha al menos 30 segundos. Con esas escuchas se arman las tendencias de la semana y las recomendaciones, que indican por qué se recomiendan. Para que haya datos desde el principio, el servidor crea 500 oyentes de prueba con sus escuchas.
- [$group - MongoDB](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)

### Publicación
La dirección del servidor se define con una variable (`VITE_API_URL`), así la misma página funciona en un computador local y publicada. Como la página publicada usa conexión segura (HTTPS), el servidor también debe usarla; para obtener un certificado gratuito se necesita un nombre de dominio, así que se usa uno de sslip.io que apunta a la dirección del servidor en AWS.
- [Variables de entorno - Vite](https://vite.dev/guide/env-and-mode)
- [CORS - MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

### Accesibilidad
Los campos tienen etiquetas visibles, los botones que solo muestran un ícono tienen una descripción para lectores de pantalla, las canciones se recorren con Tab y se reproducen con Enter, y siempre se ve qué elemento está seleccionado.
- [aria-label - MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label)

## Problemáticas
El proyecto se inició prácticamente el primer día de clases. El grupo tiene experiencia previa, incluso laboral, pero siempre aparecen retos nuevos, y para resolverlos se recurrió principalmente a la documentación oficial.

### Conflictos al unir las ramas
Al unir el trabajo de cada integrante, varias veces se cruzaban cambios en los mismos archivos, y hubo que resolverlos a mano.

### Fechas con un día menos
JavaScript interpreta las fechas sin hora (`"2024-05-17"`) en hora universal, así que en Chile aparecían con un día menos. Se les agrega `T00:00:00` para que se lean en hora local.
- [Date time string format - MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date#date_time_string_format)

### Música que se cortaba al cambiar de sección
Cada sección tenía su propio reproductor, y al cambiar de sección se perdía. Se dejó un solo reproductor para toda la página.

### Errores del servidor que pasaban desapercibidos
Cuando el servidor respondía con un error, la página lo tomaba como si todo hubiera salido bien. Ahora revisa la respuesta antes de usarla y muestra el error.
- [Checking response status - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_response_status)

### Nombres de usuario con solo espacios
En una revisión se detectó que se podía crear una cuenta con un nombre formado solo por espacios: el formulario lo impedía, pero el servidor no. Se agregó esa validación en el servidor.

### Playlists que no aparecían
Las playlists se guardaban asociadas al nombre de usuario tal como se escribió, por ejemplo `"marin "`, y al pedirlas el navegador quitaba el espacio final, así que no se encontraban. Además, dos usuarios con el mismo nombre compartían playlists. Desde entonces el servidor identifica a cada usuario por su correo.

### Página en blanco por el bloqueador de anuncios
Los bloqueadores de anuncios cortan los archivos que tienen `cookieconsent` en el nombre, y en el modo de desarrollo eso impedía cargar la página. En la página publicada no pasa.

## Historial de trabajo
1. Placeholder de login como base para aprender backend. [web-rmf](https://github.com/facundoahumada-out/web-rmf)
2. Vistas del frontend.
3. Conexión con el backend: login, registro, géneros y catálogo desde Jamendo.
4. Reproductor fijo, primero por vista y después uno solo para toda la app.
5. Correcciones de la entrega 2: validaciones, estados de carga y error, accesibilidad y componentes reutilizables.
6. Favoritos, playlists, cola, historial y búsqueda.

### Entrega 3
7. Validación en el backend y migración a Mongoose.
8. Rutas protegidas por token, dueño y rol, y cierre de sesión que invalida el token.
9. Playlists completas: eliminar, renombrar y reordenar.
10. Historial guardado, tendencias, recomendaciones y filtros por género y año.
11. Roles Artista y Administrador con sus paneles.
12. Despliegue en AWS EC2 y Vercel, y registro de pruebas.

## Referencias usadas a lo largo
- [Llamadas a Jamendo para importar canciones](https://developer.jamendo.com/v3.0/tracks)
- [Traer datos de una API externa y guardarlos en Mongo](https://baraksaidoff.medium.com/seed-mongodb-using-external-api-in-node-js-e73f7a85ea5)
- [updateOne con upsert: true para no duplicar canciones](https://www.mongodb.com/es/docs/drivers/node/current/crud/update/modify/)
- [Agregar una canción sin repetirla](https://www.mongodb.com/docs/manual/reference/operator/update/addtoset/)
- [Quitar una canción de la playlist](https://www.mongodb.com/docs/manual/reference/operator/update/pull/)
- [Proyecto que también guarda la playlist como un arreglo de IDs de canciones](https://github.com/nabeelmaklai/MAaaPlaylist)
- [Rutas GET/POST/PATCH/DELETE y req.params](https://expressjs.com/en/5x/guide/routing/)
- [Permitir que el front (Vite) llame al backend](https://expressjs.com/en/resources/middleware/cors/)
- [Guía para conectar el front y el back con fetch](https://www.freecodecamp.org/news/create-a-react-frontend-a-node-express-backend-and-connect-them-together-c5798926047c/)
- [App de música con la misma estructura](https://github.com/AKS1719/React-Music-player)
- [Proyecto de ejemplo con modelos de Mongoose - MDN](https://github.com/mdn/express-locallibrary-tutorial/tree/main/models)
- [Proxy inverso con Nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- [Certificados HTTPS con certbot](https://certbot.eff.org/)
- [Publicar un proyecto de Vite en Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Pasar datos a un componente con props y `children` - React](https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children)
- [Mostrar contenido según una condición - React](https://react.dev/learn/conditional-rendering)
- [Reaccionar a lo que escribe el usuario con estado - React](https://react.dev/learn/reacting-to-input-with-state)
- [Detener la propagación de un clic - React](https://react.dev/learn/responding-to-events#stopping-propagation)
- [Suscribirse a eventos del navegador - React](https://react.dev/learn/synchronizing-with-effects#subscribing-to-events)
- [Usar fetch - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [Response.ok - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok)
- [Validación nativa de formularios - MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation)
- [String.prototype.trim() - MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim)
- [Window.prompt() - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/prompt)
- [Date.toLocaleDateString() - MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString)
- [Propagación de eventos (event bubbling) - MDN](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling)
- [KeyboardEvent.code - MDN](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code)
- [Patrón de botón accesible - W3C](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
- [Tutorial de Express con Mongoose - MDN](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/mongoose)
- [Paquete cors para Express](https://github.com/expressjs/cors)
- [crypto.randomUUID - Node.js](https://nodejs.org/api/crypto.html)
- [dotenv: cargar variables de entorno](https://github.com/motdotla/dotenv)
- [Cómo el navegador interpreta una URL - WHATWG](https://url.spec.whatwg.org/#concept-basic-url-parser)
- [Mantener Node corriendo con pm2](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Dominios que apuntan a una IP - sslip.io](https://sslip.io/)
- [Direcciones IP elásticas - AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/elastic-ip-addresses-eip.html)
- [Lista de acceso por IP - MongoDB Atlas](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- [Códigos de estado HTTP - MDN](https://developer.mozilla.org/es/docs/Web/HTTP/Reference/Status)
