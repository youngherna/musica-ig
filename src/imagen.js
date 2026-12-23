import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';

const ANCHO = 1080;
const ALTO = 1350;
const MARGEN = 84;
const LADO = 720;
const PAPEL = '#ffffff';
const TINTA = '#141414';
const GRIS = '#5f5f5f';

const require = createRequire(import.meta.url);
const fuente = (peso) =>
  join(dirname(require.resolve('@fontsource/bricolage-grotesque/package.json')), 'files',
    `bricolage-grotesque-latin-${peso}-normal.woff2`);
if (!GlobalFonts.registerFromPath(fuente(800), 'Titulo')) throw new Error('No se pudo cargar la tipografía del título');
if (!GlobalFonts.registerFromPath(fuente(500), 'Texto')) throw new Error('No se pudo cargar la tipografía del texto');

// Colores de las fundas originales: figura, base, acento
const PALETAS = [
  ['#1f3a2e', '#f08a4b', '#f6efe0'],
  ['#e4572e', '#2b1a3d', '#fff3e2'],
  ['#20264f', '#f2c14e', '#f3f1fb'],
  ['#f2b5c4', '#a3142f', '#3a0c18'],
  ['#0e6e78', '#d8f07a', '#f0fbf7'],
  ['#efc93d', '#1d4fa3', '#14203a'],
];

/** Generador pseudoaleatorio: la misma canción siempre produce la misma imagen. */
function azarDesde(texto) {
  let s = createHash('sha256').update(texto).digest().readUInt32LE(0);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function partirEnLineas(ctx, texto, anchoMax) {
  const lineas = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && ctx.measureText(prueba).width > anchoMax) {
      lineas.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  return [...lineas, actual];
}

/** Busca el tamaño más grande con el que el texto cabe en el ancho y número de líneas. */
function ajustar(ctx, texto, familia, { max, min, lineas: maxLineas }) {
  const ancho = ANCHO - MARGEN * 2;
  for (let tam = max; ; tam -= 4) {
    ctx.font = `${tam}px ${familia}`;
    const lineas = partirEnLineas(ctx, texto, ancho);
    if (lineas.length <= maxLineas && lineas.every((l) => ctx.measureText(l).width <= ancho)) return { tam, lineas };
    if (tam <= min) {
      const cortadas = lineas.slice(0, maxLineas);
      const ultima = cortadas.length - 1;
      return {
        tam,
        lineas: cortadas.map((l, i) => {
          const seCorta = i === ultima && lineas.length > maxLineas;
          let t = l;
          while (ctx.measureText(t + (seCorta || t !== l ? '…' : '')).width > ancho) t = t.slice(0, -1);
          return seCorta || t !== l ? `${t.trimEnd()}…` : t;
        }),
      };
    }
  }
}

function circulo(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function dibujarVinilo(ctx, x, y, radio, etiqueta, centro, azar) {
  circulo(ctx, x, y, radio, '#131214');

  // Reflejo de luz: dos haces opuestos que giran con el disco.
  const luz = ctx.createConicGradient(-0.75 + azar() * 0.5, x, y);
  for (const p of [0, 0.5]) {
    luz.addColorStop(p, 'rgba(255,255,255,0)');
    luz.addColorStop(p + 0.07, 'rgba(255,255,255,0.26)');
    luz.addColorStop(p + 0.14, 'rgba(255,255,255,0)');
  }
  luz.addColorStop(1, 'rgba(255,255,255,0)');
  circulo(ctx, x, y, radio - 6, luz);

  // Surcos finos, con separaciones más marcadas entre "pistas".
  const radioEtiqueta = radio * 0.36;
  for (let r = radioEtiqueta + 16; r < radio - 8; r += 5) {
    const separacion = azar() < 0.1;
    ctx.strokeStyle = separacion ? 'rgba(0,0,0,0.75)' : `rgba(255,255,255,${0.05 + azar() * 0.09})`;
    ctx.lineWidth = separacion ? 4 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  circulo(ctx, x, y, radioEtiqueta, etiqueta);
  circulo(ctx, x, y, 11, centro);
}

/** Fundas originales, para cuando la canción no trae portada. Dibujan en un cuadrado de lado L. */
const DISENOS = [
  // Mosaico de cuartos de círculo
  (ctx, L, azar, [a, b]) => {
    const n = 4;
    const c = L / n;
    for (let i = 0; i < n * n; i++) {
      const giro = Math.floor(azar() * 4);
      ctx.save();
      ctx.translate((i % n) * c + c / 2, Math.floor(i / n) * c + c / 2);
      ctx.rotate((giro * Math.PI) / 2);
      ctx.fillStyle = azar() < 0.65 ? a : b;
      ctx.beginPath();
      ctx.moveTo(-c / 2, -c / 2);
      ctx.arc(-c / 2, -c / 2, c, 0, Math.PI / 2);
      ctx.fill();
      ctx.restore();
    }
  },
  // Barras, como una forma de onda
  (ctx, L, azar, [a, b]) => {
    const n = 13;
    const paso = L / (n + 1);
    const fase = azar() * 6;
    ctx.lineCap = 'round';
    ctx.lineWidth = paso * 0.58;
    for (let i = 0; i < n; i++) {
      const alto = L * (0.08 + 0.3 * Math.abs(Math.sin(i * 0.55 + fase)) * (0.55 + azar() * 0.45));
      ctx.strokeStyle = i % 4 === 2 ? b : a;
      ctx.beginPath();
      ctx.moveTo(paso * (i + 1), L / 2 - alto);
      ctx.lineTo(paso * (i + 1), L / 2 + alto);
      ctx.stroke();
    }
  },
  // Sol sobre franjas
  (ctx, L, azar, [a, b]) => {
    circulo(ctx, L * (0.35 + azar() * 0.3), L * 0.44, L * (0.24 + azar() * 0.07), b);
    ctx.fillStyle = a;
    let y = L * (0.46 + azar() * 0.06);
    for (let alto = L * 0.018; y < L; alto *= 1.5) {
      ctx.fillRect(0, y, L, alto);
      y += alto + L * 0.032;
    }
  },
];

async function dibujarFunda(ctx, x, y, lado, portada, [figura, base, acento], azar) {

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = base;
  ctx.fillRect(x, y, lado, lado);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, lado, lado);
  ctx.clip();
  ctx.translate(x, y);
  if (portada) {
    // Recorte centrado: la portada llena la funda sin deformarse.
    const img = await loadImage(portada);
    const corte = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - corte) / 2, (img.height - corte) / 2, corte, corte, 0, 0, lado, lado);
  } else {
    DISENOS[Math.floor(azar() * DISENOS.length)](ctx, lado, azar, [figura, acento]);
  }
  ctx.restore();
}

/** Devuelve un JPEG (Buffer) de 1080x1350. */
export async function crearImagen({ cancion, artista, album, portada }, { usuario = '', textoEnImagen = true } = {}) {
  const azar = azarDesde(`${cancion}|${artista}`);
  const colores = PALETAS[Math.floor(azar() * PALETAS.length)];
  const lienzo = createCanvas(ANCHO, ALTO);
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = PAPEL;
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // Funda centrada con un vinilo asomándose por cada lado.
  const x = (ANCHO - LADO) / 2;
  const y = textoEnImagen ? 130 : (ALTO - LADO) / 2;
  const radio = LADO * 0.41;
  const borde = 24;
  for (const cx of [borde + radio, ANCHO - borde - radio]) {
    dibujarVinilo(ctx, cx, y + LADO / 2, radio, colores[1], PAPEL, azar);
  }
  await dibujarFunda(ctx, x, y, LADO, portada, colores, azar);

  if (textoEnImagen) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let linea = y + LADO + 34;
    const escribir = (texto, familia, color, opciones, interlineado) => {
      const { tam, lineas } = ajustar(ctx, texto, familia, opciones);
      ctx.font = `${tam}px ${familia}`;
      ctx.fillStyle = color;
      for (const l of lineas) {
        linea += tam * interlineado;
        ctx.fillText(l, ANCHO / 2, linea);
      }
    };
    escribir(cancion, 'Titulo', TINTA, { max: 84, min: 46, lineas: 2 }, 1.02);
    linea += 14;
    escribir(artista, 'Texto', TINTA, { max: 46, min: 36, lineas: 1 }, 1.2);
    if (album) escribir(album, 'Texto', GRIS, { max: 38, min: 32, lineas: 1 }, 1.3);
    if (usuario) {
      ctx.font = '32px Texto';
      ctx.fillStyle = GRIS;
      ctx.fillText(`@${usuario.replace(/^@/, '')}`, ANCHO / 2, ALTO - 70);
    }
  }
  return lienzo.encode('jpeg', 92);
}
