// Uso: node src/ley.js vista 21858 | preparar | publicar
// Cada ley es un archivo leyes/NUMERO.json. "vista" no publica; "preparar" y "publicar" los usa GitHub Actions.
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { leerConfig } from './config.js';
import { crearLaminas, describirLaminas, ESTILOS, TIPOS_PORTADA } from './ley-imagen.js';
import { miCuenta, publicarCarrusel, ResultadoIncierto } from './instagram.js';

const CARPETA = process.env.CARPETA_LEYES ?? 'leyes';
const ESTADOS = ['pendiente', 'aprobado', 'publicando', 'publicado', 'fallida', 'revisar'];

export function validarLey(ley, archivo) {
  const e = [];
  const t = (v) => typeof v === 'string' && v.trim() !== '';
  if (!/^\d{1,2}\.\d{3}$/.test(ley.numero ?? '')) e.push('"numero" debe ser como "21.858"');
  else if (archivo && archivo !== `${ley.numero.replace('.', '')}.json`) e.push(`el archivo debe llamarse ${ley.numero.replace('.', '')}.json`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ley.publicada ?? '')) e.push('"publicada" debe ser AAAA-MM-DD');
  if (!/^https:\/\/www\.bcn\.cl\/leychile\/navegar\?idNorma=\d+$/.test(ley.url ?? '')) e.push('"url" debe ser la de bcn.cl/leychile');
  if (!t(ley.texto) || ley.texto.length > 2200) e.push('"texto" es obligatorio, de hasta 2200 caracteres');
  else if (!ley.texto.includes(ley.url)) e.push('"texto" debe incluir la url oficial');
  if ((ley.texto?.match(/#[\p{L}\p{N}_]+/gu) ?? []).length > 5) e.push('máximo 5 hashtags');
  if (!ESTADOS.includes(ley.estado)) e.push(`estado "${ley.estado}" no válido`);
  const p = ley.portada ?? {};
  const pide = { subrayado: ['oficial', 'destacado', 'significa'], cifra: ['cifra', 'titular', 'detalle'], 'antes-hoy': ['titular'], pregunta: ['pregunta', 'pie'] };
  if (!TIPOS_PORTADA.includes(p.tipo)) e.push(`portada.tipo debe ser: ${TIPOS_PORTADA.join(', ')}`);
  else for (const c of pide[p.tipo]) if (!t(p[c])) e.push(`falta portada.${c}`);
  if (p.tipo === 'subrayado' && t(p.oficial) && !p.oficial.includes(p.destacado)) e.push('"destacado" debe ser un fragmento exacto de "oficial"');
  if (p.tipo === 'antes-hoy') for (const l of ['antes', 'hoy']) for (const c of ['valor', 'unidad', 'nota']) if (!t(p[l]?.[c])) e.push(`falta portada.${l}.${c}`);
  if (p.opciones && (!Array.isArray(p.opciones) || p.opciones.length > 3)) e.push('máximo 3 opciones');
  const f = ley.cambios?.filas;
  if (!t(ley.cambios?.titulo) || !Array.isArray(f) || f.length < 2 || f.length > 4 || !f.every((x) => t(x.texto))) e.push('"cambios" necesita titulo y de 2 a 4 filas con texto');
  if (ley.estilo !== undefined) {
    if (!Object.hasOwn(ESTILOS, ley.estilo)) e.push(`estilo debe ser: ${Object.keys(ESTILOS).join(', ')}`);
    else if (p.tipo !== 'subrayado' || f?.length !== 4 || !f.every((x) => t(x.valor) && (ley.estilo !== 'casa' || t(x.antes))) || !t(ley.cambios?.pie) || !t(ley.aplica?.pie) || ley.aplica?.bloques?.length !== 2) e.push('el estilo necesita portada "subrayado", 4 filas con valor (en "casa", también con antes), 2 bloques y los dos pies');
  }
  const b = ley.aplica?.bloques;
  if (!t(ley.aplica?.titulo) || !Array.isArray(b) || b.length < 1 || b.length > 3 || !b.every((x) => t(x.titulo) && t(x.texto))) e.push('"aplica" necesita titulo y de 1 a 3 bloques');
  return e;
}

function leerLeyes() {
  return readdirSync(CARPETA).filter((a) => a.endsWith('.json')).sort().map((archivo) => {
    const ley = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8'));
    const errores = validarLey(ley, archivo);
    if (errores.length) throw new Error(`Problemas en ${archivo}:\n- ${errores.join('\n- ')}`);
    return { archivo, ley };
  });
}

const guardar = ({ archivo, ley }) => writeFileSync(join(CARPETA, archivo), JSON.stringify(ley, null, 2) + '\n');
const salida = (v) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `hay_post=${v}\n`);

async function vista(numero) {
  const x = leerLeyes().find((l) => l.archivo === `${numero?.replace('.', '')}.json`);
  if (!x) throw new Error(`No existe leyes/${numero}.json`);
  rmSync('vista', { recursive: true, force: true });
  mkdirSync('vista');
  (await crearLaminas(x.ley)).forEach((img, i) => writeFileSync(`vista/${i + 1}.jpg`, img));
  writeFileSync('vista/texto.txt', x.ley.texto + '\n');
  console.log(`Vista previa de la Ley ${x.ley.numero} en vista/`);
}

async function preparar() {
  const leyes = leerLeyes();
  const colgada = leyes.find((l) => l.ley.estado === 'publicando');
  if (colgada) throw new Error(`${colgada.archivo} quedó a medio publicar. Mira tu perfil y corrige su estado a "publicado" o "aprobado".`);
  const x = leyes.find((l) => l.ley.estado === 'aprobado');
  if (!x) { console.log('No hay leyes aprobadas'); return salida('false'); }
  mkdirSync('publicaciones', { recursive: true });
  delete x.ley.error;
  x.ley.imagenes = (await crearLaminas(x.ley)).map((img, i) => {
    const ruta = `publicaciones/ley-${x.archivo.replace('.json', '')}-${i + 1}.jpg`;
    writeFileSync(ruta, img);
    return ruta;
  });
  x.ley.estado = 'publicando';
  guardar(x);
  salida('true');
}

async function esperarImagen(url) {
  for (let i = 0; i < 10; i++) {
    const r = await fetch(url, { method: 'HEAD' }).catch(() => null);
    if (r?.ok) return;
    await new Promise((ok) => setTimeout(ok, Number(process.env.PAUSA_IMAGEN_MS ?? 6000)));
  }
  throw new Error(`La imagen no está disponible públicamente: ${url}`);
}

async function publicar() {
  const base = process.env.URL_BASE;
  if (!base) throw new Error('Falta URL_BASE');
  const x = leerLeyes().find((l) => l.ley.estado === 'publicando');
  if (!x) throw new Error('No hay ninguna ley en estado "publicando"');
  const { ley } = x;
  try {
    for (const r of ley.imagenes) await esperarImagen(`${base}/${r}`);
    const alts = describirLaminas(ley);
    const { id, enlace } = await publicarCarrusel({
      cuenta: await miCuenta(leerConfig().usuario),
      imagenes: ley.imagenes.map((r, i) => ({ url: `${base}/${r}`, alt: alts[i].slice(0, 900) })),
      texto: ley.texto,
    });
    ley.estado = 'publicado';
    if (id) ley.idInstagram = id;
    if (enlace) ley.enlace = enlace;
    console.log(`Publicada: Ley ${ley.numero} ${enlace ?? ''}`);
  } catch (error) {
    ley.estado = error instanceof ResultadoIncierto ? 'revisar' : 'fallida';
    ley.error = error.message;
    console.error(error.message);
    process.exitCode = 1;
  }
  guardar(x);
}

const [, principal, comando, numero] = process.argv;
if (principal?.endsWith('ley.js')) {
  try {
    if (comando === 'vista') await vista(numero);
    else if (comando === 'preparar') await preparar();
    else if (comando === 'publicar') await publicar();
    else throw new Error('Uso: node src/ley.js vista NUMERO | preparar | publicar');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
