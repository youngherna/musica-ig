# Leyes nuevas v0.1

Publica en Instagram las leyes nuevas de Chile, explicadas en simple, como carrusel de 4 láminas:
portada, qué cambia, ¿me toca a mí? y dónde leerla.

## Cómo funciona

1. Cada ley es un archivo `leyes/NUMERO.json`. Usa `leyes/21858.json` de modelo.
2. `npm run ley 21858` genera las láminas y el texto en `vista/`, sin publicar.
3. Al subir la ley a la rama `leyes-v0.1` en estado `aprobado`, GitHub Actions la publica.

Portadas: `subrayado`, `cifra`, `antes-hoy` y `pregunta`. Si un texto no cabe, el comando avisa cuál acortar.

| Estado | Significado |
|---|---|
| `pendiente` | Borrador. No se publica. |
| `aprobado` | Se publica al subirla. |
| `publicando` | En curso. Lo pone el sistema. |
| `publicado` | Ya salió. `enlace` lleva al post. |
| `fallida` | No salió. El motivo está en `error`. |
| `revisar` | No se sabe si salió. Mira tu perfil antes de volver a aprobarla. |

## Fuente

Los datos salen del texto oficial en <https://www.bcn.cl/leychile>. Cada post cita la ley e indica que es un resumen.

## Conexión con Instagram

1. Instagram profesional (Creador) vinculado a una **página de Facebook**.
2. App en <https://developers.facebook.com/apps> con la API de Instagram **con inicio de sesión de Facebook**.
3. Genera un token de usuario en el Explorador de la API Graph y ejecuta `npm run conectar`: lo cambia por el de la
   página, que no tiene fecha de vencimiento, y lo guarda como secreto `IG_TOKEN`.
4. Nunca pongas un token en un archivo.

El repositorio tiene que ser público, porque Instagram descarga las láminas desde ahí.
