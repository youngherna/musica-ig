// Estilo "condominio": cada lámina es un rincón de un edificio: fachada, casilleros, ascensor y citófono.
// En "cambios", cada fila es un casillero: "texto" es el rótulo y "valor" la respuesta. "aplica" lleva 2 bloques.
import { W, H, M, TINTA, AMARILLO, BLANCO, ROJO, VERDE, medir, pintar, escribir, lamina, extremos, flecha, marca } from './ley-imagen.js';

const NOCHE = '#0A332F', ROSA = '#F8C6CC', MENTA = '#C4E6D6', CREMA = '#FFF6E6', METAL = '#DCE1E2', SOMBRA = '#9DA9AA';

const rect = (ctx, x, y, w, h, color, r = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const borde = (ctx, x, y, w, h, color, grosor, r = 0) => { ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke(); };
const circulo = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
const centrado = (ctx, m, x, y, color) => { ctx.textAlign = 'center'; const fin = pintar(ctx, m, x, y, color); ctx.textAlign = 'left'; return fin; };

function portada({ significa }, ley) {
  const { lienzo, ctx } = lamina(ROSA);
  marca(ctx, M, 67, 74);
  extremos(ctx, 'Salió ley', `Ley ${ley.numero}`, M + 92, W - M, 116, TINTA);
  escribir(ctx, significa, M, 168, TINTA, { ancho: W - 2 * M, alto: 400, max: 124, min: 70, fuente: 'Archivo900', ls: -0.035, lh: 0.98 });

  // Edificio con ventanas; algunas encendidas.
  const y0 = 640;
  rect(ctx, 60, y0, W - 120, H - y0, VERDE);
  rect(ctx, 36, y0 - 26, W - 72, 34, NOCHE);
  const luces = new Set([1, 6, 9, 14, 17]);
  for (let i = 0; i < 20; i++) {
    const x = 112 + (i % 5) * 178, y = y0 + 58 + Math.floor(i / 5) * 172;
    rect(ctx, x, y, 144, 116, luces.has(i) ? AMARILLO : '#2C7269');
    rect(ctx, x + 68, y, 8, 116, VERDE);
    rect(ctx, x - 8, y + 116, 160, 12, NOCHE);
  }

  // El certificado, con timbre.
  ctx.save();
  ctx.translate(560, 985); ctx.rotate(-0.07);
  rect(ctx, -238, -262, 500, 560, 'rgba(6,30,28,.45)');
  rect(ctx, -250, -280, 500, 560, CREMA);
  borde(ctx, -226, -256, 452, 512, VERDE, 5);
  escribir(ctx, 'Certificado de residencia', -190, -222, TINTA, { ancho: 380, alto: 130, max: 56, min: 40, fuente: 'Archivo900', ls: -0.025, lh: 1 });
  [380, 340, 360].forEach((w, i) => rect(ctx, -190, -70 + i * 42, w, 14, SOMBRA));
  rect(ctx, -190, 190, 170, 6, TINTA);
  ctx.translate(110, 135); ctx.rotate(-0.2);
  ctx.strokeStyle = ROJO; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-38, 4); ctx.lineTo(-10, 34); ctx.lineTo(42, -32); ctx.stroke();
  ctx.restore();
  rect(ctx, W - 270, H - 146, 190, 92, AMARILLO, 46);
  flecha(ctx, W - 113, H - 100, TINTA);
  return lienzo;
}

function cambios({ titulo, filas, pie }) {
  const { lienzo, ctx } = lamina(MENTA);
  escribir(ctx, titulo, M, 70, TINTA, { ancho: W - 2 * M, alto: 120, max: 112, min: 60, fuente: 'Archivo900', ls: -0.035, lh: 1 });
  // Muro de casilleros de correo.
  const x0 = 56, y0 = 226, w = (W - 2 * x0 - 24) / 2, h = 452;
  rect(ctx, x0 - 22, y0 - 22, W - 2 * x0 + 44, 2 * h + 24 + 44, NOCHE, 22);
  filas.forEach((f, i) => {
    const x = x0 + (i % 2) * (w + 24), y = y0 + Math.floor(i / 2) * (h + 24), d = f.destacado;
    rect(ctx, x, y, w, h, d ? AMARILLO : CREMA, 12);
    // Ranura; del destacado asoma una carta.
    if (d) { rect(ctx, x + 108, y + 14, w - 216, 40, BLANCO); borde(ctx, x + 108, y + 14, w - 216, 40, TINTA, 4); }
    rect(ctx, x + 70, y + 46, w - 140, 20, TINTA, 10);
    circulo(ctx, x + w - 34, y + h - 38, 13, TINTA);
    const r = medir(ctx, f.texto, { ancho: w - 72, alto: 90, max: 38, min: 32, fuente: 'Archivo700', lh: 1.12 });
    pintar(ctx, r, x + 36, y + 96, d ? TINTA : VERDE);
    const y1 = y + 96 + r.alto + 14, alto = y + h - 62 - y1;
    pintar(ctx, medir(ctx, f.valor, { ancho: w - 72, alto, max: d ? 116 : 50, min: 36, fuente: d ? 'Archivo900' : 'Archivo800', ls: d ? -0.035 : -0.015, lh: d ? 0.96 : 1.1 }), x + 36, y1, TINTA);
  });
  escribir(ctx, pie, M, 1216, TINTA, { ancho: W - 2 * M, alto: 100, max: 36, min: 30, fuente: 'Archivo600', lh: 1.3 });
  return lienzo;
}

function aplica({ titulo, bloques, pie }) {
  const { lienzo, ctx } = lamina(VERDE);
  // Visor del ascensor.
  rect(ctx, 130, 64, W - 260, 146, TINTA, 20);
  const t = medir(ctx, titulo, { ancho: W - 340, alto: 110, max: 92, min: 56, fuente: 'Archivo900', ls: -0.03, lh: 1 });
  centrado(ctx, t, W / 2, 64 + (146 - t.alto) / 2, AMARILLO);
  // Marco y dos puertas.
  const x = 74, y = 268, w = (W - 2 * x) / 2, h = 852;
  rect(ctx, x - 26, y - 26, 2 * w + 52, h + 26, NOCHE);
  // Ambas puertas usan el mismo tamaño de letra: el del texto más largo.
  const op = { ancho: w - 76, alto: h - 380, max: 52, min: 38, fuente: 'Archivo600', lh: 1.2 };
  const max = Math.min(...bloques.map((b) => medir(ctx, b.texto, op).tam));
  bloques.forEach((b, i) => {
    const px = x + i * w;
    rect(ctx, px + (i ? 5 : 0), y, w - 5, h, i ? METAL : CREMA);
    const an = w - 76;
    const bt = medir(ctx, b.titulo, { ancho: an, alto: 130, max: 124, min: 60, fuente: 'Archivo900', ls: -0.035, lh: 1 });
    pintar(ctx, bt, px + 40, y + 44, i ? ROJO : VERDE);
    escribir(ctx, b.texto, px + 40, y + 44 + bt.alto + 24, TINTA, { ...op, max });
  });
  // Flechas de subir y bajar, una por puerta.
  [[x + 40, -1, VERDE], [x + w + 40, 1, ROJO]].forEach(([fx, s, c]) => {
    const cy = y + h - 82;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(fx, cy - 26 * s); ctx.lineTo(fx + 72, cy - 26 * s); ctx.lineTo(fx + 36, cy + 30 * s); ctx.closePath(); ctx.fill();
  });
  rect(ctx, 0, y + h, W, 20, METAL);
  rect(ctx, 0, y + h + 20, W, H - y - h - 20, NOCHE);
  escribir(ctx, pie, M, y + h + 58, BLANCO, { ancho: W - 2 * M, alto: 130, max: 38, min: 32, fuente: 'Archivo500', lh: 1.3 });
  return lienzo;
}

function fuente(ley) {
  const { lienzo, ctx } = lamina(NOCHE);
  const uno = { ancho: W - 2 * M, alto: 200, min: 30 };
  escribir(ctx, 'Léela tú también', M, 70, BLANCO, { ...uno, max: 118, fuente: 'Archivo900', ls: -0.04, lh: 1 });
  // Citófono: la pantalla muestra el número de la ley.
  const x = M, y = 226, w = W - 2 * M, h = 850;
  rect(ctx, x, y, w, h, ROSA, 40);
  rect(ctx, x + 44, y + 44, w - 88, 312, TINTA, 22);
  escribir(ctx, 'Busca en bcn.cl/leychile', x + 84, y + 72, AMARILLO, { ancho: w - 168, alto: 60, max: 42, min: 32, fuente: 'Archivo700' });
  const n = medir(ctx, ley.numero, { ancho: w - 168, alto: 210, max: 210, min: 90, fuente: 'Archivo900', ls: -0.03, lh: 0.95 });
  pintar(ctx, n, x + 80, y + 134, BLANCO);
  // Teclado a la izquierda, datos a la derecha.
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].forEach((d, i) => {
    const cx = x + 100 + (i % 3) * 116, cy = y + 440 + Math.floor(i / 3) * 112;
    circulo(ctx, cx, cy, 46, d === '' ? (i === 9 ? ROJO : VERDE) : CREMA);
    if (d) centrado(ctx, medir(ctx, d, { ancho: 80, alto: 60, max: 48, min: 48, fuente: 'Archivo800', lh: 1 }), cx, cy - 24, TINTA);
  });
  const dx = x + 440, da = w - 440 - 40;
  const fecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${ley.publicada}T00:00:00Z`));
  let yy = escribir(ctx, 'Publicada en el Diario Oficial', dx, y + 398, TINTA, { ancho: da, alto: 100, max: 38, min: 32, fuente: 'Archivo600', lh: 1.15 });
  yy = escribir(ctx, fecha, dx, yy + 10, TINTA, { ancho: da, alto: 130, max: 58, min: 40, fuente: 'Archivo900', ls: -0.025, lh: 1.02 });
  escribir(ctx, 'Compártela con quien la necesite', dx, yy + 50, VERDE, { ancho: da, alto: 160, max: 46, min: 34, fuente: 'Archivo800', lh: 1.1 });
  escribir(ctx, 'Resumen hecho a partir del texto oficial. No reemplaza la ley ni es asesoría legal.', M, 1140, BLANCO, { ...uno, max: 40, fuente: 'Archivo500', lh: 1.3 });
  return lienzo;
}

export const laminasCondominio = (ley) => [portada(ley.portada, ley), cambios(ley.cambios), aplica(ley.aplica), fuente(ley)];
