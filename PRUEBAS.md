# Registro de pruebas – Sonora

| | |
|---|---|
| **Versión probada** | commit `01d25b4` de `master`, la misma que está publicada |
| **Fecha** | 05-12-2026 |
| **Página** | https://sonora-music-udp.vercel.app |
| **Servidor (API)** | https://100-30-169-111.sslip.io, en AWS, con la base de datos en MongoDB Atlas |
| **Cómo se probó** | Las pruebas de la API se hicieron enviando cada solicitud directamente al servidor, como lo haría la página publicada (se pueden repetir con curl o Postman). Los resultados se confirmaron revisando la base de datos. Las pruebas de interfaz se hicieron a mano en la página publicada. |
| **Cuentas** | `oyente500@sonora.test`, `oyente499@sonora.test`, `oyente498@sonora.test`, `oyente1@sonora.test` (Oyente), `artista@sonora.test` (Artista, vinculado a *Jonathan Dimmel*), `admin@sonora.test` (Administrador). La contraseña de las cuentas de prueba está en `backend/seeding.js`. |

Las pruebas de la API se hicieron antes de volver a generar los datos de prueba para la presentación. Por eso los identificadores de usuarios y playlists que aparecen como evidencia ya no existen, pero los casos se pueden repetir igual con las cuentas actuales.

**Resumen:** 57 pruebas de la API, 1 de persistencia de datos y 8 de interfaz: todas dieron el resultado esperado (**OK**).

## Cómo leer los resultados

Cada prueba indica el código que el servidor **debía** responder (columna **Esperado**) y el que **respondió** (columna **Obtenido**), junto con el mensaje que devolvió. Los códigos significan:

| Código | Significado |
|---|---|
| 200 | Todo bien |
| 201 | Se creó lo pedido |
| 204 | Se hizo lo pedido (sin mensaje de vuelta) |
| 400 | Los datos enviados no son válidos |
| 401 | No hay una sesión iniciada (o ya se cerró) |
| 403 | Hay sesión, pero ese usuario no tiene permiso |
| 404 | Lo que se busca no existe |
| 409 | Ya existe (por ejemplo, un correo ya registrado) |

## Cómo repetir los casos

Cada prueba es una solicitud al servidor; lo que se envía está en la columna **Solicitud**. Las que requieren sesión necesitan el *token* (una especie de llave) que entrega el servidor al iniciar sesión.

### Con curl

1. Iniciar sesión y copiar el `token` que aparece en la respuesta:

```bash
curl -X POST https://100-30-169-111.sslip.io/login -H 'Content-Type: application/json' -d '{"mail":"oyente500@sonora.test","password":"<contraseña de prueba>"}'
```

2. Usar ese token en las demás solicitudes. Por ejemplo, para crear una playlist (C-01):

```bash
curl -i -X POST https://100-30-169-111.sslip.io/user/playlists -H 'Authorization: Bearer <token>' -H 'Content-Type: application/json' -d '{"name":"Pruebas Entrega 3"}'
```

Para ver las playlists (C-02):

```bash
curl -i https://100-30-169-111.sslip.io/user/playlists -H 'Authorization: Bearer <token>'
```

Para eliminar una playlist:

```bash
curl -i -X DELETE https://100-30-169-111.sslip.io/user/playlists/delete-playlist -H 'Authorization: Bearer <token>' -H 'Content-Type: application/json' -d '{"playlist_id":"<id de la playlist>"}'
```

La opción `-i` muestra el código de respuesta, que se compara con la columna **Esperado**.

### Con Postman

1. Crear una solicitud `POST` a `https://100-30-169-111.sslip.io/login`. En **Body → raw → JSON** escribir `{"mail":"oyente500@sonora.test","password":"<contraseña de prueba>"}` y enviarla. Copiar el `token` de la respuesta.
2. Para cada prueba, elegir el método y la dirección que indica la columna **Solicitud**. En **Authorization** elegir **Bearer Token** y pegar el token. Si la prueba envía datos, escribirlos en **Body → raw → JSON**.
3. Enviar y comparar el código que muestra Postman con la columna **Esperado**.

Las canciones usadas son `1213626`, `469560` y `992661`, las primeras del catálogo. El identificador de una playlist cambia cada vez que se crea, así que hay que usar el `id` que devuelve el servidor al crearla.

## 1. Crear, ver, modificar y eliminar playlists (CRUD)

**Contexto:** sesión iniciada como `oyente500@sonora.test`. Se sigue siempre la misma playlist, usando su identificador.

| ID | Prueba | Solicitud | Esperado | Obtenido (evidencia) | Estado |
|---|---|---|---|---|---|
| C-01 | Crear la playlist "Pruebas Entrega 3" | `POST /user/playlists` `{"name": "Pruebas Entrega 3"}` | 201 | 201 {"id": "6b1482a0764412a82a6a5e72"} | OK |
| C-02 | Ver mis playlists: aparece la nueva | `GET /user/playlists` | 200 | 200 [1 playlist]<br>id 6b1482a0764412a82a6a5e72 \| nombre "Pruebas Entrega 3" \| canciones 0 | OK |
| C-03 | Agregar dos canciones | `POST /user/playlists/add-song` `{"playlist_id": "6b1482a0764412a82a6a5e72", "song_id": "1213626"}` | 200 | 200 {"mensaje": "Canción agregada"} | OK |
| C-03b | Revisar que quedaron en el orden en que se agregaron | `GET /user/playlists` | 200 | 200 [1 playlist]<br>id 6b1482a0764412a82a6a5e72 \| nombre "Pruebas Entrega 3" \| canciones 2 | OK |
| C-04 | Agregar otra vez la misma canción | `POST /user/playlists/add-song` `{"playlist_id": "6b1482a0764412a82a6a5e72", "song_id": "1213626"}` | 200 | 200 {"mensaje": "Canción agregada"} | OK |
| C-04b | Revisar que no se repitió (sigue con 2) | `GET /user/playlists` | 200 | 200 [1 playlist]<br>id 6b1482a0764412a82a6a5e72 \| nombre "Pruebas Entrega 3" \| canciones 2 | OK |
| C-05 | Cambiarle el nombre | `PATCH /user/playlists/rename-playlist` `{"playlist_id": "6b1482a0764412a82a6a5e72", "name": "Pruebas renombrada"}` | 200 | 200 {"mensaje": "Playlist renombrada"} | OK |
| C-06 | Cambiar el orden de las canciones | `PATCH /user/playlists/reorder` `{"playlist_id": "6b1482a0764412a82a6a5e72", "songs": ["469560", "1213626"]}` | 200 | 200 {"mensaje": "Orden actualizado"} | OK |
| C-06b | Revisar el nombre y el orden nuevos | `GET /user/playlists` | 200 | 200 [1 playlist]<br>id 6b1482a0764412a82a6a5e72 \| nombre "Pruebas renombrada" \| canciones 2 | OK |
| C-07 | Quitar una canción | `POST /user/playlists/remove-song` `{"playlist_id": "6b1482a0764412a82a6a5e72", "song_id": "1213626"}` | 200 | 200 {"mensaje": "Canción eliminada"} | OK |
| C-07b | Revisar que queda una sola | `GET /user/playlists` | 200 | 200 [1 playlist]<br>id 6b1482a0764412a82a6a5e72 \| nombre "Pruebas renombrada" \| canciones 1 | OK |

## 2. Validación del servidor

**Contexto:** servidor funcionando; las pruebas que requieren sesión usan la cuenta `oyente500` (o `admin` en V-17 y V-18). Aquí se envían datos incorrectos a propósito, para comprobar que el servidor los rechaza. En los registros rechazados se comprobó después, con un login y revisando la base de datos, que **no se creó** el usuario; en V-08 y V-11 se comprobó que la playlist **no cambió**.

| ID | Prueba | Solicitud | Esperado | Obtenido (evidencia) | Estado |
|---|---|---|---|---|---|
| V-01 | Registrarse con un nombre de solo espacios | `POST /register` `{"name": "   ", "mail": "v01@sonora.test", "password": "12345678"}` | 400 | 400 {"error": "El nombre de usuario no puede estar vacío"}<br>después: login de v01@sonora.test → 401 (no se creó) | OK |
| V-02 | Registrarse con un correo mal escrito | `POST /register` `{"name": "prueba", "mail": "hola", "password": "12345678"}` | 400 | 400 {"error": "El correo no tiene un formato válido"} | OK |
| V-03 | Registrarse con una contraseña de 3 caracteres | `POST /register` `{"name": "prueba", "mail": "v03@sonora.test", "password": "123"}` | 400 | 400 {"error": "La contraseña debe tener al menos 8 caracteres"}<br>después: login de v03@sonora.test → 401 (no se creó) | OK |
| V-04 | Registrarse con un nombre de 31 caracteres | `POST /register` `{"name": "x"×31, "mail": "v04@sonora.test", "password": "12345678"}` | 400 | 400 {"error": "El nombre de usuario no puede superar los 30 caracteres."}<br>después: login de v04@sonora.test → 401 (no se creó) | OK |
| V-05 | Registrarse con un correo que ya existe | `POST /register` `{"name": "otro", "mail": "oyente500@sonora.test", "password": "12345678"}` | 409 | 409 {"error": "El correo ya está registrado"} | OK |
| V-06 | Iniciar sesión con la contraseña equivocada | `POST /login` `{"mail": "oyente500@sonora.test", "password": "incorrecta"}` | 401 | 401 {"error": "Contraseña incorrecta"} | OK |
| V-07 | Crear una playlist con nombre de solo espacios | `POST /user/playlists` `{"name": "   "}` | 400 | 400 {"error": "Playlist validation failed: name: El nombre es obligatorio"} | OK |
| V-08 | Poner a una playlist un nombre de 60 caracteres | `PATCH /user/playlists/rename-playlist` `{"playlist_id": "6b1482a0764412a82a6a5e72", "name": "x"×60}` | 400 | 400 {"error": "Path 'name' ('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx...', length 60) is longer than the maximum allowed len…<br>después: nombre sigue "Pruebas renombrada" | OK |
| V-09 | Agregar una canción a una playlist con un identificador mal escrito | `POST /user/playlists/add-song` `{"playlist_id": "hola", "song_id": "1213626"}` | 400 | 400 {"error": "Playlist inválida"} | OK |
| V-10 | Agregar una canción a una playlist que no existe | `POST /user/playlists/add-song` `{"playlist_id": "000000000000000000000000", "song_id": "1213626"}` | 404 | 404 {"error": "La playlist no existe"} | OK |
| V-11 | Reordenar repitiendo una canción | `PATCH /user/playlists/reorder` `{"playlist_id": "6b1482a0764412a82a6a5e72", "songs": ["469560", "469560"]}` | 400 | 400 {"error": "La lista debe tener exactamente las mismas canciones de la playlist"} | OK |
| V-12 | Elegir solo 2 géneros | `PATCH /user/preferences` `{"genres": ["Rock", "Pop"]}` | 400 | 400 {"error": "Elige al menos 3 géneros"} | OK |
| V-13 | Elegir un género que no existe | `PATCH /user/preferences` `{"genres": ["Rock", "Pop", "Reggaetón"]}` | 400 | 400 {"error": "Hay géneros que no son válidos"} | OK |
| V-14 | Dar like a una canción que no existe | `POST /user/likes` `{"song_id": "no-existe"}` | 404 | 404 {"error": "La canción no existe"} | OK |
| V-15 | Registrar una escucha de 10 segundos (menos del mínimo) | `POST /user/history` `{"song_id": "1213626", "seconds": 10}` | 400 | 400 {"error": "La reproducción no alcanzó el mínimo de 30 segundos"} | OK |
| V-16 | Registrar una escucha más larga que la canción | `POST /user/history` `{"song_id": "1213626", "seconds": 999999}` | 400 | 400 {"error": "Los segundos escuchados superan la duración de la canción"} | OK |
| V-17 | El admin deja vacío el título de una canción | `PATCH /admin/songs/update` `{"song_id": "1213626", "title": "   "}` | 400 | 400 {"error": "El título es obligatorio"} | OK |
| V-18 | El admin vincula una cuenta a un artista que no existe | `PATCH /admin/users/role` `{"user_id": "000000000000000000000000", "rol": "Artista", "artist_name": "Nadie"}` | 400 | 400 {"error":"No hay canciones del artista \"Nadie\""}<br>después: el usuario sigue con rol Oyente | OK |

## 3. Acceso restringido

**Contexto:** se usa la playlist de `oyente500` creada en C-01, y `oyente499` hace de "otro usuario". Se comprueba que nadie pueda usar la aplicación sin sesión, tocar lo que no es suyo o entrar a funciones de otro rol. En A-04 se revisó después que la playlist **seguía existiendo**. A-11 y A-12 comprueban que el servidor solo responda a la página publicada y no a otros sitios web.

| ID | Prueba | Solicitud | Esperado | Obtenido (evidencia) | Estado |
|---|---|---|---|---|---|
| A-01 | Ver playlists sin iniciar sesión | `GET /user/playlists` | 401 | 401 {"error": "Falta token"} | OK |
| A-02 | Ver playlists con un token falso | `GET /user/playlists` | 401 | 401 {"error": "Token inválido o expirado"} | OK |
| A-03 | Otro usuario intenta cambiar el nombre de la playlist | `PATCH /user/playlists/rename-playlist` `{"playlist_id": "6b1482a0764412a82a6a5e72", "name": "hackeada"}` | 403 | 403 {"error": "No se puede modificar la playlist"} | OK |
| A-04 | Otro usuario intenta eliminar la playlist | `DELETE /user/playlists/delete-playlist` `{"playlist_id": "6b1482a0764412a82a6a5e72"}` | 403 | 403 {"error": "No se puede modificar la playlist"}<br>después: la playlist sigue existiendo | OK |
| A-05 | Un oyente entra a la lista de usuarios del admin | `GET /admin/users` | 403 | 403 {"error": "No tienes permiso para esta acción"} | OK |
| A-06 | Un oyente intenta desactivar una canción | `PATCH /admin/songs/update` `{"song_id": "1213626", "isActive": false}` | 403 | 403 {"error": "No tienes permiso para esta acción"} | OK |
| A-07 | Un oyente entra al panel de artista | `GET /artist/me` | 403 | 403 {"error": "No tienes permiso para esta acción"} | OK |
| A-08 | Un artista entra al panel de administración | `GET /admin/songs` | 403 | 403 {"error": "No tienes permiso para esta acción"} | OK |
| A-09 | El admin intenta quitarse su propio rol | `PATCH /admin/users/role` `{"user_id": "6b1051d1f9e13dadbddc965d", "rol": "Oyente"}` | 400 | 400 {"error": "No puedes quitarte el rol de administrador a ti mismo"} | OK |
| A-10 | Cerrar sesión | `POST /logout` | 204 | 204 (sin cuerpo) | OK |
| A-10b | Usar el token después de cerrar sesión | `GET /protected` | 401 | 401 {"error": "La sesión fue cerrada"} | OK |
| A-11 | Solicitud desde la página publicada | `OPTIONS /login` | 204 | 204 (sin cuerpo)<br>Access-Control-Allow-Origin: https://sonora-music-udp.vercel.app | OK |
| A-12 | Solicitud desde otro sitio web (https://otro.com) | `OPTIONS /login` | 204 | 204 (sin cuerpo)<br>Access-Control-Allow-Origin: https://sonora-music-udp.vercel.app (no coincide: el navegador bloquea) | OK |

## 4. Funciones de usuario

**Contexto:** con los datos de prueba cargados (500 oyentes y 7.500 reproducciones). La canción `2155707` (*Don't Give Up*) está en el historial de `oyente500`. Al final se dejó todo como estaba: la canción volvió a habilitarse, se quitó el like y se borró la biografía de prueba.

| ID | Prueba | Solicitud | Esperado | Obtenido (evidencia) | Estado |
|---|---|---|---|---|---|
| R-01 | Dar like a una canción | `POST /user/likes` `{"song_id": "992661"}` | 201 | 201 {"mensaje": "Like Guardado"} | OK |
| R-01b | Dar like otra vez a la misma canción | `POST /user/likes` `{"song_id": "992661"}` | 201 | 201 {"mensaje": "Like Guardado"}<br>después: la canción aparece 1 vez en mis favoritos | OK |
| R-01c | Quitar el like | `DELETE /user/likes` `{"song_id": "992661"}` | 204 | 204 (sin cuerpo) | OK |
| R-02 | Registrar una escucha de 45 segundos (más del mínimo de 30) | `POST /user/history` `{"song_id": "992661", "seconds": 45}` | 201 | 201 {"mensaje": "Reproducción registrada"}<br>después: es la primera del historial (16 en total) | OK |
| R-03 | Recomendaciones: dicen por qué se recomiendan y no repiten lo escuchado | `GET /user/recommendations` | 200 | 200 [lista de 15]<br>15 canciones \| criterio: "Lo más popular en Sonora según tus preferencias: Pop, Lo-fi, Electrónica" | OK |
| R-04 | Tendencias: ordenadas por escuchas de los últimos 7 días | `GET /songs/trending` | 200 | 200 [lista de 20]<br>20 canciones \| primera: 25 reproducciones esta semana | OK |
| R-05 | El admin desactiva una canción que está en el historial de oyente500 | `PATCH /admin/songs/update` `{"song_id": "2155707", "isActive": false}` | 200 | 200 la canción queda con `isActive: false` (desactivada) | OK |
| R-05b | La canción desactivada ya no aparece en el catálogo | `GET /songs` | 200 | 200 [lista de 499]<br>no aparece en /songs | OK |
| R-05c | No se pueden registrar nuevas escuchas de esa canción | `POST /user/history` `{"song_id": "2155707", "seconds": 60}` | 404 | 404 {"error": "La canción no existe o no está disponible"} | OK |
| R-05d | El historial anterior se conserva | `GET /user/history` | 200 | 200 [lista de 16]<br>sigue en el historial (1 vez/veces), marcada isActive=false | OK |
| R-05e | El admin la vuelve a activar | `PATCH /admin/songs/update` `{"song_id": "2155707", "isActive": true}` | 200 | 200 la canción queda con `isActive: true` (activa de nuevo) | OK |
| R-06 | El artista ve sus canciones y cuántas veces se escucharon | `GET /artist/me` | 200 | 200 datos del artista y sus canciones<br>Jonathan Dimmel: 14 canciones, 114 reproducciones | OK |
| R-07 | El artista guarda su biografía | `PATCH /artist/bio` `{"bio": "Biografía de prueba"}` | 200 | 200 {"mensaje": "Biografía guardada"} | OK |
| R-07b | El perfil público muestra la biografía | `GET /artists/Jonathan%20Dimmel` | 200 | 200 {"name": "Jonathan Dimmel", "bio": "Biografía de prueba"}<br>bio: "Biografía de prueba" | OK |
| R-07c | Biografía de 1001 caracteres (más del máximo) | `PATCH /artist/bio` `{"bio": "x"×1001}` | 400 | 400 {"error": "La biografía no puede superar los 1000 caracteres"} | OK |

## 5. Los datos se mantienen al reiniciar el servidor (persistencia)

**Contexto:** con la cuenta `oyente1@sonora.test` se crea una playlist, se le agrega una canción y se le cambia el nombre. Después se reinicia el servidor (sin tocar la base de datos) y se vuelve a consultar.

| ID | Momento | Resultado |
|---|---|---|
| P-01 | Antes del reinicio | id 6b14833b02176be9d3654b3f \| nombre: Persistencia modificada \| canciones: ['1586071'] |
| | Reinicio | Reinicio del servidor: pid 2038 \| reinicios 3 |
| | Después del reinicio | id 6b14833b02176be9d3654b3f \| nombre: Persistencia modificada \| canciones: ['1586071'] |
| | **Resultado** | Mismo identificador, mismo nombre nuevo y misma canción. **OK** |

Al terminar, la playlist de prueba se eliminó.

## 6. Pruebas de interfaz en la página web publicada

| ID | Prueba | Pasos | Esperado | Estado |
|---|---|---|---|---|
| U-01 | Flujo principal | Registrarse → elegir 3 géneros en Welcome → buscar una canción → reproducirla → crear una playlist y agregarla | Cada paso muestra su resultado y queda guardado | OK ([evidencia](#u-01-flujo-principal)) |
| U-02 | Historial | Escuchar una canción más de 30 s → Biblioteca → Historial | La canción aparece con su hora | OK ([evidencia](#u-02-historial)) |
| U-03 | Sesión | Recargar la página con la sesión iniciada; luego cerrar sesión | Sigue dentro al recargar; al cerrar sesión vuelve al inicio | OK ([evidencia](#u-03-sesión)) |
| U-04 | Validación en el formulario | Registrarse con un correo ya usado | Se muestra el mensaje del backend ("El correo ya está registrado") | OK ([evidencia](#u-04-correo-repetido)) |
| U-05 | Panel de artista | Entrar como `artista@sonora.test` → Mi música | Se ven el artista vinculado, sus canciones y sus reproducciones; se puede escribir la biografía | OK ([evidencia](#u-05-panel-de-artista)) |
| U-06 | Panel de administración | Entrar como `admin@sonora.test` → Administración → desactivar y volver a activar una canción | La canción cambia de estado y vuelve | OK ([evidencia](#u-06-panel-de-administración)) |
| U-07 | Celular y computador | Abrir Inicio en celular (393 px) y en escritorio | Todo se puede usar y leer en ambos anchos | OK ([evidencia](#u-07-celular-y-computador)) |
| U-08 | Teclado | Recorrer el flujo con Tab / Shift+Tab y Enter | El foco es visible y se puede reproducir con Enter | OK ([evidencia](#u-08-teclado)) |

### U-01: Flujo principal

Probado el 05-12-2026 en https://sonora-music-udp.vercel.app con una cuenta nueva (`prueba@sonora.test`). Después se comprobó en la base de datos que el usuario quedó guardado con los géneros Rock, Pop e Indie, y la playlist `playlist1` con la canción *Cool Cat*.

| Paso | Captura |
|---|---|
| 1. Registro | ![Formulario de registro](docs/pruebas/U-01-1-registro.png) |
| 2. Elegir 3 géneros en Welcome | ![Welcome con Rock, Pop e Indie elegidos](docs/pruebas/U-01-2-welcome.png) |
| 3. Buscar "cool cat" y reproducirla | ![Búsqueda con la canción sonando en el reproductor](docs/pruebas/U-01-3-busqueda-reproduccion.png) |
| 4. Crear la playlist `playlist1` | ![Biblioteca con la playlist creada, 0 canciones](docs/pruebas/U-01-4-playlist-creada.png) |
| 5. La canción agregada a la playlist | ![Playlist con Cool Cat](docs/pruebas/U-01-5-cancion-agregada.png) |

### U-02: Historial

Con la cuenta `prueba@sonora.test` se escuchó *Cool Cat* y, al pasar los 30 segundos, apareció en Biblioteca → Historial. En el servidor quedó registrada esa escucha a las 18:48 (hora de Chile), con 30 segundos escuchados.

![Historial con Cool Cat a las 18:48](docs/pruebas/U-02-historial.png)

### U-03: Sesión

Al recargar la página con la sesión iniciada, la app volvió a Inicio con el mismo usuario. Al cerrar sesión, volvió a la página de inicio pública, y desde ese momento el token anterior ya no sirve (prueba A-10b). Las dos acciones quedaron registradas en el servidor.

| Paso | Captura |
|---|---|
| Recargar con la sesión iniciada | ![Inicio después de recargar, con el usuario prueba](docs/pruebas/U-03-1-recarga-con-sesion.png) |
| Después de cerrar sesión | ![Página de inicio pública después del logout](docs/pruebas/U-03-2-despues-de-logout.png) |

### U-04: Correo repetido

Al intentar registrar `prueba1` con el correo `prueba@sonora.test`, que ya existía, el formulario muestra el mensaje del servidor ("El correo ya está registrado", como en V-05) y la cuenta no se crea: en la base de datos no existe ningún usuario `prueba1`.

![Error "El correo ya está registrado" en el registro](docs/pruebas/U-04-correo-repetido.png)

### U-05: Panel de artista

La cuenta de prueba `artista@sonora.test` (nombre de usuario *Artista*) está vinculada al artista del catálogo *Jonathan Dimmel*. Su panel muestra sus 14 canciones, el total de reproducciones en Sonora, la más escuchada, el estado de cada canción y el formulario de biografía. Guardar la biografía está comprobado contra la API en los casos R-07 a R-07c.

![Panel de artista de Jonathan Dimmel](docs/pruebas/U-05-panel-artista.png)

### U-06: Panel de administración

Con `admin@sonora.test` se desactivó la canción *Over Me* (Jemex) y se volvió a activar. Los cambios quedaron registrados en el servidor, y en la base de datos la canción quedó activa de nuevo.

| Paso | Captura |
|---|---|
| Canción desactivada | ![Over Me marcada como Inactiva](docs/pruebas/U-06-1-cancion-desactivada.png) |
| Canción activada de nuevo | ![Over Me marcada como Activa](docs/pruebas/U-06-2-cancion-activada.png) |

### U-07: Celular y computador

La misma pantalla de Inicio en un celular (iPhone de 393 px de ancho, simulado con las herramientas de Chrome) y en un computador (1902 px). En el celular se mantienen el menú, la búsqueda, los filtros y los botones de cada canción, y el reproductor se reduce a los controles principales.

| Ancho | Captura |
|---|---|
| 393 px (celular) | ![Inicio en un iPhone de 393 px](docs/pruebas/U-07-1-movil.png) |
| 1902 px | ![Inicio en escritorio](docs/pruebas/U-07-2-escritorio.png) |

### U-08: Teclado

Se recorrió la página solo con el teclado (Tab y Shift+Tab): siempre se ve qué elemento está seleccionado. Por ejemplo, en la captura de U-02 se ve el recuadro sobre la pestaña "Historial".
