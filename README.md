# musica-ig

Publica recomendaciones de música en Instagram como foto: la portada con dos vinilos detrás.
Al subir a `musica` una canción en estado `aprobado`, GitHub Actions la publica en unos minutos.

## Lista de canciones

```json
{
  "cancion": "Nombre de la canción",
  "artista": "Artista",
  "album": "Nombre del álbum",
  "portada": "portadas/mi-imagen.jpg",
  "comentario": "",
  "hashtags": [],
  "estado": "aprobado"
}
```

Solo `cancion`, `artista` y `estado` son obligatorios. Se publica una canción por ejecución.
Sin `portada` se dibuja una funda original. El repositorio es público y las portadas suelen tener derechos de autor.

| Estado | Significado |
|---|---|
| `pendiente` | Borrador. No se publica. |
| `aprobado` | Se publica en la próxima ejecución. |
| `publicando` | En curso. Lo pone el sistema. |
| `publicado` | Ya salió. `enlace` lleva al post. |
| `fallida` | No salió. El motivo está en `error`. |
| `revisar` | No se sabe si salió. Mira tu perfil antes de volver a aprobarla. |

## Conexión con Instagram

1. Instagram profesional (Creador) vinculado a una **página de Facebook**.
2. App en <https://developers.facebook.com/apps> con la API de Instagram **con inicio de sesión de Facebook**.
3. Genera un token de usuario en el Explorador de la API Graph y ejecuta `npm run conectar`: lo cambia por el de la
   **página**, que no tiene fecha de vencimiento, y lo guarda como secreto `IG_TOKEN`.
4. Nunca pongas un token en un archivo.
5. Prueba sin publicar: `gh workflow run publicar.yml -f modo=verificar`

## Límites

- Se publica **sin música**: Meta no permite agregarla a fotos por esta vía, y el catálogo que ofrece para Reels
  no tiene artistas conocidos (probado en diciembre de 2026).
- El repositorio tiene que ser público, porque Instagram descarga la imagen desde ahí.
