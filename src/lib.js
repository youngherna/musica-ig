import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// Se puede apuntar a otro archivo en las pruebas.
export const RUTA_CANCIONES = process.env.RUTA_CANCIONES ?? 'canciones.json';

// pendiente  -> borrador
// aprobado   -> se publica en la próxima ejecución
// publicando -> hay una publicación en curso
// publicado  -> ya está en Instagram
// fallida    -> no salió; mira "error"
// revisar    -> no se sabe si alcanzó a publicarse; revísalo a mano
export const ESTADOS = ['pendiente', 'aprobado', 'publicando', 'publicado', 'fallida', 'revisar'];

const MAX_TEXTO = 2200;
const MAX_HASHTAGS = 5;

export const leerConfig = () => JSON.parse(readFileSync('config.json', 'utf8'));

export function leerCanciones() {
  const canciones = JSON.parse(readFileSync(RUTA_CANCIONES, 'utf8'));
  const errores = validar(canciones, leerConfig());
  if (errores.length) throw new Error(`Problemas en canciones.json:\n- ${errores.join('\n- ')}`);
  return canciones;
}

export const guardarCanciones = (canciones) =>
  writeFileSync(RUTA_CANCIONES, JSON.stringify(canciones, null, 2) + '\n');

export function validar(canciones, config) {
  if (!Array.isArray(canciones)) return ['debe ser una lista'];
  const errores = [];
  canciones.forEach((c, i) => {
    const donde = `canción ${i + 1} (${c.cancion ?? 'sin nombre'})`;
    for (const campo of ['cancion', 'artista']) {
      if (typeof c[campo] !== 'string' || !c[campo].trim()) errores.push(`${donde}: falta "${campo}"`);
    }
    if (!ESTADOS.includes(c.estado)) errores.push(`${donde}: estado "${c.estado}" no válido`);
    if (c.hashtags !== undefined && !Array.isArray(c.hashtags)) {
      errores.push(`${donde}: "hashtags" debe ser una lista`);
      return;
    }
    if (!['pendiente', 'aprobado', 'publicando'].includes(c.estado)) return;
    if (c.portada && !/^portadas\/[^/]+\.(jpe?g|png|webp)$/i.test(c.portada)) {
      errores.push(`${donde}: "portada" debe ser un JPG, PNG o WebP dentro de portadas/`);
    } else if (c.portada && !existsSync(c.portada)) errores.push(`${donde}: no existe ${c.portada}`);
    if (hashtagsDe(c, config).length > MAX_HASHTAGS) errores.push(`${donde}: más de ${MAX_HASHTAGS} hashtags`);
    if (armarTexto(c, config).length > MAX_TEXTO) errores.push(`${donde}: el texto supera ${MAX_TEXTO} caracteres`);
  });
  return errores;
}

const hashtagsDe = (c, config) => [...new Set([...(c.hashtags ?? []), ...(config.hashtags ?? [])])];

export function armarTexto(c, config) {
  const titulo = `${c.cancion} · ${c.artista}` + (c.album ? `\nÁlbum: ${c.album}` : '');
  return [titulo, c.comentario?.trim(), hashtagsDe(c, config).join(' ')]
    .filter(Boolean)
    .join('\n\n');
}

/** Fecha de hoy (AAAA-MM-DD) en la zona configurada. */
export const fechaLocal = (zonaHoraria, fecha = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria }).format(fecha);
