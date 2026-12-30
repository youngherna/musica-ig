// Dibuja las 4 láminas del carrusel de una ley. Si un texto no cabe, falla y dice cuál: nunca lo corta.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { laminasCasa } from './ley-casa.js';
import { laminasCondominio } from './ley-condominio.js';

export const W = 1080, H = 1350, M = 80;
export const TINTA = '#15171C', AMARILLO = '#FFDD2E', BLANCO = '#FFFFFF', HOJA = '#DDE3EA', GRIS = '#5A616C', VERDE = '#0F4C46', AZUL = '#0B3BA7', ROJO = '#DA2A1C';

const require = createRequire(import.meta.url);
const registrar = (paquete, archivo, alias) => {
  const ruta = join(dirname(require.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo);
  if (!GlobalFonts.registerFromPath(ruta, alias)) throw new Error(`No se pudo cargar la tipografía ${archivo}`);
};
for (const p of [500, 600, 700, 800, 900]) registrar('archivo', `archivo-latin-${p}-normal.woff2`, `Archivo${p}`);
registrar('source-serif-4', 'source-serif-4-latin-400-normal.woff2', 'Serif');

export const fijar = (ctx, tam, fuente, ls = 0) => {
  ctx.font = `${tam}px ${fuente}`;
  ctx.letterSpacing = `${(tam * ls).toFixed(2)}px`;
};

function lineasDe(ctx, texto, ancho) {
  const lineas = [];
  let actual = '';
  for (const p of texto.trim().split(/\s+/)) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (actual && ctx.measureText(prueba).width > ancho) { lineas.push(actual); actual = p; } else actual = prueba;
  }
  return [...lineas, actual];
}

/** Elige el mayor tamaño que cabe en ancho x alto. */
export function medir(ctx, texto, { ancho, alto, max, min, fuente, ls = 0, lh = 1.2 }) {
  for (let tam = max; tam >= min; tam -= 2) {
    fijar(ctx, tam, fuente, ls);
    const lineas = lineasDe(ctx, texto, ancho);
    if (lineas.length * tam * lh <= alto && lineas.every((l) => ctx.measureText(l).width <= ancho)) {
      return { tam, lineas, alto: lineas.length * tam * lh, fuente, ls, lh };
    }
  }
  throw new Error(`Texto demasiado largo para la imagen, acórtalo: "${texto}"`);
}

export function pintar(ctx, m, x, y, color) {
  fijar(ctx, m.tam, m.fuente, m.ls);
  ctx.fillStyle = color;
  m.lineas.forEach((l, i) => ctx.fillText(l, x, y + m.tam * m.lh * i + m.tam * (m.lh / 2 + 0.35)));
  return y + m.alto;
}

export const escribir = (ctx, texto, x, y, color, op) => pintar(ctx, medir(ctx, texto, op), x, y, color);

export function lamina(fondo) {
  const lienzo = createCanvas(W, H);
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, W, H);
  return { lienzo, ctx };
}

export function extremos(ctx, izq, der, x1, x2, y, color, tam = 36) {
  fijar(ctx, tam, 'Archivo700');
  ctx.fillStyle = color;
  ctx.fillText(izq, x1, y);
  if (der) ctx.fillText(der, x2 - ctx.measureText(der).width, y);
}

export function flecha(ctx, x2, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x2 - 118, y); ctx.lineTo(x2 - 6, y);
  ctx.moveTo(x2 - 24, y - 17); ctx.lineTo(x2 - 6, y); ctx.lineTo(x2 - 24, y + 17);
  ctx.stroke();
}

/** Foto de perfil de la cuenta: círculo amarillo con un globo de texto. */
export function marca(ctx, x, y, d, circulo = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(d / 1080, d / 1080);
  if (circulo) { ctx.fillStyle = AMARILLO; ctx.beginPath(); ctx.arc(540, 540, 540, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = BLANCO;
  ctx.beginPath(); ctx.roundRect(200, 225, 680, 500, 72); ctx.fill();
  ctx.beginPath(); ctx.moveTo(325, 700); ctx.lineTo(325, 885); ctx.lineTo(525, 700); ctx.fill();
  [[340, 340, AZUL], [480, 444, ROJO], [260, 548, AZUL]].forEach(([w, ly, c]) => { ctx.fillStyle = c; ctx.fillRect(300, ly, w, 62); });
  ctx.restore();
}

const portadas = {
  subrayado({ oficial, destacado, significa }, ley) {
    const { lienzo, ctx } = lamina(HOJA);
    const px = 136, ancho = W - px * 2;
    // Se mide primero lo de abajo: la hoja ocupa el resto.
    const sig = medir(ctx, significa, { ancho: W - px - 72, alto: 330, max: 104, min: 60, fuente: 'Archivo900', ls: -0.03, lh: 1 });
    const ySig = H - 170 - sig.alto;
    const finHoja = ySig - 130;
    ctx.fillStyle = BLANCO;
    ctx.fillRect(72, 72, W - 144, finHoja - 72);
    fijar(ctx, 32, 'Archivo600');
    ctx.fillStyle = '#4A515C';
    ctx.fillText('Lo que dice la ley', px, 160);
    const num = `Ley ${ley.numero}`;
    ctx.fillText(num, W - px - ctx.measureText(num).width, 160);

    const m = medir(ctx, oficial, { ancho, alto: finHoja - 72 - 200, max: 92, min: 46, fuente: 'Serif', lh: 1.27 });
    fijar(ctx, m.tam, 'Serif');
    const plano = m.lineas.join(' ');
    const desde = plano.indexOf(destacado), hasta = desde + destacado.length;
    let pos = 0;
    m.lineas.forEach((l, i) => {
      const a = Math.max(desde - pos, 0), b = Math.min(hasta - pos, l.length);
      const top = 200 + i * m.tam * m.lh;
      if (b > a) {
        const tramo = l.slice(a, b).trim();
        const x = px + ctx.measureText(l.slice(0, l.indexOf(tramo, a))).width;
        ctx.fillStyle = AMARILLO;
        ctx.fillRect(x - 10, top + m.tam * 0.04, ctx.measureText(tramo).width + 20, m.tam * 1.2);
      }
      pos += l.length + 1;
    });
    pintar(ctx, m, px, 200, TINTA);

    fijar(ctx, 36, 'Archivo700');
    ctx.fillStyle = TINTA;
    ctx.fillText('Lo que significa', px, ySig - 28);
    pintar(ctx, sig, px, ySig, TINTA);
    marca(ctx, px, H - 126, 64);
    extremos(ctx, 'Salió ley', '', px + 82, 0, H - 82, TINTA);
    flecha(ctx, W - 72, H - 94, TINTA);
    return lienzo;
  },

  cifra({ cifra, titular, detalle }, ley) {
    const { lienzo, ctx } = lamina(AMARILLO);
    marca(ctx, M, 67, 74);
    extremos(ctx, 'Salió ley', `Ley ${ley.numero}`, M + 92, W - M, 116, TINTA);
    const det = medir(ctx, detalle, { ancho: W - 2 * M, alto: 160, max: 42, min: 34, fuente: 'Archivo500', lh: 1.25 });
    const tit = medir(ctx, titular, { ancho: W - 2 * M, alto: 270, max: 84, min: 54, fuente: 'Archivo800', ls: -0.02, lh: 1.02 });
    const yDet = H - 190 - det.alto, yTit = yDet - 34 - tit.alto;
    const num = medir(ctx, cifra, { ancho: W - 2 * M, alto: yTit - 200, max: 700, min: 150, fuente: 'Archivo900', ls: -0.05, lh: 0.8 });
    pintar(ctx, num, M - num.tam * 0.03, 160 + (yTit - 200 - num.alto) / 2 + 10, TINTA);
    pintar(ctx, tit, M, yTit, TINTA);
    pintar(ctx, det, M, yDet, TINTA);
    extremos(ctx, 'Qué cambia para ti', '', M, 0, H - 82, TINTA);
    flecha(ctx, W - M, H - 94, TINTA);
    return lienzo;
  },

  'antes-hoy'({ titular, antes, hoy }, ley) {
    const { lienzo, ctx } = lamina(TINTA);
    extremos(ctx, 'Salió ley', `Ley ${ley.numero}`, M, W - M, 100, BLANCO);
    const tit = medir(ctx, titular, { ancho: W - 2 * M, alto: 200, max: 92, min: 56, fuente: 'Archivo800', ls: -0.03, lh: 1 });
    const y0 = 140 + tit.alto + 44;
    pintar(ctx, tit, M, 140, BLANCO);
    [[antes, 'Antes', 0, M, '#C9CFD8', '#3B414B'], [hoy, 'Hoy', W / 2, W / 2 + 60, AMARILLO, TINTA]].forEach(([d, rotulo, xf, x, fondo, color]) => {
      ctx.fillStyle = fondo;
      ctx.fillRect(xf, y0, W / 2, H - y0);
      const ancho = W / 2 - (x - xf) - 40;
      escribir(ctx, rotulo, x, y0 + 46, color, { ancho, alto: 60, max: 48, min: 48, fuente: 'Archivo700' });
      const v = medir(ctx, d.valor, { ancho, alto: 330, max: 300, min: 64, fuente: 'Archivo900', ls: -0.03, lh: 0.95 });
      const u = medir(ctx, d.unidad, { ancho, alto: 170, max: 44, min: 34, fuente: 'Archivo600', lh: 1.15 });
      const n = medir(ctx, d.nota, { ancho, alto: 130, max: 36, min: 32, fuente: 'Archivo500' });
      const yV = y0 + (H - y0 - v.alto - u.alto) / 2;
      pintar(ctx, v, x, yV, color);
      pintar(ctx, u, x, yV + v.alto + 10, color);
      pintar(ctx, n, x, H - 60 - n.alto, color);
    });
    return lienzo;
  },

  pregunta({ pregunta, opciones = [], pie }, ley) {
    const { lienzo, ctx } = lamina(VERDE);
    extremos(ctx, 'Salió ley', `Ley ${ley.numero}`, M, W - M, 116, BLANCO);
    const conOpciones = opciones.length > 0;
    const finTexto = conOpciones ? 880 : 1120;
    const q = medir(ctx, pregunta, { ancho: W - 2 * M, alto: finTexto - 190, max: 154, min: 84, fuente: 'Archivo800', ls: -0.04, lh: 0.98 });
    pintar(ctx, q, M, 190 + (finTexto - 190 - q.alto) / 2, BLANCO);
    const paso = (W - 2 * M + 24) / Math.max(opciones.length, 1);
    opciones.forEach((o, i) => {
      const x = M + paso * i, a = paso - 24;
      ctx.strokeStyle = BLANCO;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x + 2.5, 940, a - 5, 190, 24);
      ctx.stroke();
      const t = medir(ctx, o, { ancho: a - 40, alto: 150, max: 104, min: 36, fuente: 'Archivo800', ls: -0.02, lh: 1 });
      ctx.textAlign = 'center';
      pintar(ctx, t, x + a / 2, 940 + (190 - t.alto) / 2, BLANCO);
      ctx.textAlign = 'left';
    });
    escribir(ctx, pie, M, H - 122, AMARILLO, { ancho: 760, alto: 60, max: 40, min: 32, fuente: 'Archivo700' });
    flecha(ctx, W - M, H - 94, AMARILLO);
    return lienzo;
  },
};

function cambios({ titulo, filas, pie }) {
  const { lienzo, ctx } = lamina(BLANCO);
  const y1 = escribir(ctx, titulo, M, 76, TINTA, { ancho: W - 2 * M, alto: 290, max: 92, min: 60, fuente: 'Archivo800', ls: -0.03, lh: 1.02 }) + 50;
  const p = pie && medir(ctx, pie, { ancho: W - 2 * M, alto: 160, max: 40, min: 32, fuente: 'Archivo500', lh: 1.3 });
  const y2 = p ? H - 76 - p.alto - 50 : H - 80;
  const pesos = filas.map((f) => (f.destacado ? 1.35 : 1));
  const unidad = (y2 - y1) / pesos.reduce((a, b) => a + b, 0);
  let y = y1;
  filas.forEach((f, i) => {
    const alto = unidad * pesos[i];
    if (f.destacado) { ctx.fillStyle = AMARILLO; ctx.fillRect(0, y, W, alto); }
    ctx.fillStyle = TINTA;
    if (!f.destacado && !filas[i - 1]?.destacado) ctx.fillRect(M, y, W - 2 * M, 4);
    if (i === filas.length - 1 && !f.destacado) ctx.fillRect(M, y + alto - 4, W - 2 * M, 4);
    const anchoValor = f.valor ? 400 : 0;
    const t = medir(ctx, f.texto, { ancho: W - 2 * M - anchoValor - (f.valor ? 30 : 0), alto: alto - 40, max: 46, min: 32, fuente: f.destacado ? 'Archivo700' : 'Archivo600', lh: 1.18 });
    pintar(ctx, t, M, y + (alto - t.alto) / 2, TINTA);
    if (f.valor) {
      const v = medir(ctx, f.valor, { ancho: anchoValor, alto: alto - 40, max: f.destacado ? 200 : 130, min: 44, fuente: 'Archivo900', ls: -0.03, lh: 0.98 });
      ctx.textAlign = 'right';
      pintar(ctx, v, W - M, y + (alto - v.alto) / 2, TINTA);
      ctx.textAlign = 'left';
    }
    y += alto;
  });
  if (p) pintar(ctx, p, M, H - 76 - p.alto, TINTA);
  return lienzo;
}

function aplica({ titulo, bloques, pie }) {
  const { lienzo, ctx } = lamina(BLANCO);
  const y1 = escribir(ctx, titulo, M, 76, TINTA, { ancho: W - 2 * M, alto: 250, max: 120, min: 64, fuente: 'Archivo800', ls: -0.04, lh: 1 }) + 56;
  const p = pie && medir(ctx, pie, { ancho: W - 2 * M, alto: 210, max: 40, min: 32, fuente: 'Archivo500', lh: 1.3 });
  const y2 = p ? H - 76 - p.alto - 56 : H - 80;
  const alto = (y2 - y1 - 28 * (bloques.length - 1)) / bloques.length;
  bloques.forEach((b, i) => {
    const y = y1 + i * (alto + 28), claro = i % 2 === 0;
    ctx.fillStyle = claro ? AMARILLO : AZUL;
    ctx.beginPath();
    ctx.roundRect(M, y, W - 2 * M, alto, 28);
    ctx.fill();
    const color = claro ? TINTA : BLANCO;
    const t = medir(ctx, b.titulo, { ancho: W - 2 * M - 96, alto: 100, max: 88, min: 52, fuente: 'Archivo900', ls: -0.03, lh: 1 });
    const x = medir(ctx, b.texto, { ancho: W - 2 * M - 96, alto: alto - 96 - t.alto - 14, max: 50, min: 34, fuente: 'Archivo600', lh: 1.22 });
    const yt = y + (alto - t.alto - 14 - x.alto) / 2;
    pintar(ctx, t, M + 48, yt, color);
    pintar(ctx, x, M + 48, yt + t.alto + 14, color);
  });
  if (p) pintar(ctx, p, M, H - 76 - p.alto, GRIS);
  return lienzo;
}

function fuente(ley) {
  const { lienzo, ctx } = lamina(AZUL);
  const uno = { ancho: W - 2 * M, alto: 200, min: 30 };
  escribir(ctx, 'Léela tú también', M, 76, BLANCO, { ...uno, max: 120, fuente: 'Archivo800', ls: -0.04, lh: 1 });
  marca(ctx, M - 46, 168, 250, false);
  escribir(ctx, 'Busca en bcn.cl/leychile', M, 420, AMARILLO, { ...uno, max: 36, fuente: 'Archivo600' });
  escribir(ctx, ley.numero, M - 6, 470, BLANCO, { ...uno, max: 190, fuente: 'Archivo900', ls: -0.05, lh: 0.95 });
  escribir(ctx, 'Publicada en el Diario Oficial', M, 710, AMARILLO, { ...uno, max: 36, fuente: 'Archivo600' });
  const fecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${ley.publicada}T00:00:00Z`));
  escribir(ctx, fecha, M, 756, BLANCO, { ...uno, max: 60, fuente: 'Archivo700' });
  escribir(ctx, 'Resumen hecho a partir del texto oficial. No reemplaza la ley ni es asesoría legal.', M, 1030, BLANCO, { ...uno, max: 40, fuente: 'Archivo500', lh: 1.3 });
  escribir(ctx, 'Compártela con quien la necesite', M, H - 136, AMARILLO, { ...uno, max: 44, fuente: 'Archivo800' });
  return lienzo;
}

export const TIPOS_PORTADA = Object.keys(portadas);

/** Estilos completos: se eligen con el campo "estilo" de la ley. Sin él, se usa el normal. */
export const ESTILOS = { casa: laminasCasa, condominio: laminasCondominio };
const normal = (ley) => [portadas[ley.portada.tipo](ley.portada, ley), cambios(ley.cambios), aplica(ley.aplica), fuente(ley)];

/** Devuelve los 4 JPEG del carrusel, en orden. */
export const crearLaminas = (ley) =>
  Promise.all((ESTILOS[ley.estilo] ?? normal)(ley)
    .map((l) => l.encode('jpeg', 92)));

/** Descripción de cada lámina para lectores de pantalla. */
export function describirLaminas(ley) {
  const p = ley.portada;
  const portada = {
    subrayado: () => `Lo que dice la ley: ${p.oficial}. Lo que significa: ${p.significa}`,
    cifra: () => `${p.cifra} ${p.titular}. ${p.detalle}`,
    'antes-hoy': () => `${p.titular}. Antes: ${p.antes.valor} ${p.antes.unidad}. Hoy: ${p.hoy.valor} ${p.hoy.unidad}`,
    pregunta: () => `${p.pregunta} ${(p.opciones ?? []).join(', ')}`,
  }[p.tipo]();
  return [
    `Ley ${ley.numero}. ${ley.estilo ? p.significa : portada}`,
    [ley.cambios.titulo, ...ley.cambios.filas.map((f) => [f.texto, f.antes && `antes, ${f.antes}; ahora`, f.valor].filter(Boolean).join(': ')), ley.cambios.pie].filter(Boolean).join('. '),
    [ley.aplica.titulo, ...ley.aplica.bloques.map((b) => `${b.titulo}: ${b.texto}`), ley.aplica.pie].filter(Boolean).join('. '),
    `Ley ${ley.numero}, publicada en el Diario Oficial el ${ley.publicada}. Texto completo en bcn.cl/leychile. Resumen hecho a partir del texto oficial. No reemplaza la ley ni es asesoría legal.`,
  ];
}
