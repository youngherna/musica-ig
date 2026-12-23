// Paso 1: elige la primera canción aprobada, crea su imagen y la marca "publicando".
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fechaLocal, guardarCanciones, leerCanciones, leerConfig } from './lib.js';
import { crearImagen } from './imagen.js';

const salida = (clave, valor) =>
  process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${clave}=${valor}\n`);

const config = leerConfig();
const canciones = leerCanciones();

const colgada = canciones.find((c) => c.estado === 'publicando');
if (colgada) {
  throw new Error(
    `"${colgada.cancion}" quedó a medio publicar en una ejecución anterior. Mira tu perfil y cambia su estado ` +
    'a "publicado" si salió, o a "aprobado" si no.',
  );
}

const c = canciones.find((x) => x.estado === 'aprobado');
if (!c) {
  console.log('No hay canciones aprobadas');
  salida('hay_post', 'false');
} else {
  delete c.error;
  const fecha = fechaLocal(config.zonaHoraria);
  const nombre = `${c.cancion}-${c.artista}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'cancion';
  mkdirSync('publicaciones', { recursive: true });
  const imagen = `publicaciones/${fecha}-${nombre}.jpg`;
  // Sin portada, el nombre va en la imagen para que se sepa qué se recomienda.
  const conTexto = config.textoEnImagen || !c.portada;
  writeFileSync(imagen, await crearImagen(c, { ...config, textoEnImagen: conTexto }));
  Object.assign(c, { estado: 'publicando', fecha, imagen });
  guardarCanciones(canciones);
  console.log(`Preparada: ${c.cancion} · ${c.artista}`);
  salida('hay_post', 'true');
}
