// Paso 2: con la imagen ya subida al repositorio, publica la canción marcada "publicando".
import { armarTexto, guardarCanciones, leerCanciones, leerConfig } from './lib.js';
import { miCuenta, publicarImagen, ResultadoIncierto } from './instagram.js';

const base = process.env.URL_BASE;
if (!base) throw new Error('Falta URL_BASE');

const config = leerConfig();
const canciones = leerCanciones();
const c = canciones.find((x) => x.estado === 'publicando');
if (!c) throw new Error('No hay ninguna canción en estado "publicando"');

async function esperarImagen(url) {
  for (let i = 0; i < 10; i++) {
    const r = await fetch(url, { method: 'HEAD' }).catch(() => null);
    if (r?.ok) return;
    await new Promise((ok) => setTimeout(ok, Number(process.env.PAUSA_IMAGEN_MS ?? 6000)));
  }
  throw new Error(`La imagen no está disponible públicamente: ${url}. ¿El repositorio es público?`);
}

try {
  const url = `${base}/${c.imagen}`;
  await esperarImagen(url);
  const { id, enlace } = await publicarImagen({
    cuenta: await miCuenta(config.usuario),
    url,
    texto: armarTexto(c, config),
    alt: `Portada de un álbum con dos vinilos detrás: ${[c.cancion, c.artista, c.album].filter(Boolean).join(', ')}`,
  });
  c.estado = 'publicado';
  if (id) c.idInstagram = id;
  if (enlace) c.enlace = enlace;
  console.log(`Publicada: ${c.cancion} · ${c.artista} ${enlace ?? ''}`);
} catch (error) {
  // Nunca se reintenta solo: "fallida" es seguro que no salió; "revisar" es que hay duda.
  c.estado = error instanceof ResultadoIncierto ? 'revisar' : 'fallida';
  c.error = error.message;
  console.error(error.message);
  process.exitCode = 1;
}
guardarCanciones(canciones);
