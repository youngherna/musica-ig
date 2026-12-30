// Estilo "casa": las 4 láminas forman una misma calle que se recorre al deslizar, de día a noche.
// Usa los mismos campos que el estilo normal; en "cambios", cada fila lleva "antes" y "valor".
// La última fila se dibuja como dos casas, con el área a escala.
import { W, H, M, TINTA, AMARILLO, BLANCO, AZUL, ROJO, VERDE, medir, pintar, escribir, lamina, extremos, flecha, marca, fijar } from './ley-imagen.js';

const SUELO = 1170, MURO = '#FFF6E6', MADERA = '#C98B4B', ZINC = '#8FA3B0', GRIS = '#B9C2C9', NOCHE = '#0A1E52';

const rect = (ctx, x, y, w, h, color, r = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const poli = (ctx, puntos, color) => { ctx.fillStyle = color; ctx.beginPath(); puntos.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); };

function calle(ctx) {
  rect(ctx, 0, SUELO, W, H - SUELO, TINTA);
  rect(ctx, 0, SUELO, W, 14, '#E9E4D8');
}

/** Árbol partido entre una lámina y la siguiente. */
function arbol(ctx, x, copa = VERDE) {
  rect(ctx, x - 9, SUELO - 130, 18, 130, '#5B3A21');
  ctx.fillStyle = copa;
  ctx.beginPath(); ctx.ellipse(x, SUELO - 185, 62, 96, 0, 0, Math.PI * 2); ctx.fill();
}

function ventana(ctx, x, y, w, h, vidrio = '#9CD3EE') {
  rect(ctx, x - 10, y - 10, w + 20, h + 20, TINTA);
  rect(ctx, x, y, w, h, vidrio);
  rect(ctx, x + w / 2 - 4, y, 8, h, TINTA);
  rect(ctx, x, y + h / 2 - 4, w, 8, TINTA);
}

function puerta(ctx, x, w, h, color) {
  rect(ctx, x, SUELO - h, w, h, color);
  ctx.fillStyle = AMARILLO;
  ctx.beginPath(); ctx.arc(x + w - 24, SUELO - h / 2, 9, 0, Math.PI * 2); ctx.fill();
}

/** Casa de frente, con techo a dos aguas. */
function casa(ctx, x, w, muro, techo, { color = MURO, tejado = ROJO, alero = 34 } = {}) {
  rect(ctx, x, SUELO - muro, w, muro, color);
  poli(ctx, [[x - alero, SUELO - muro], [x + w / 2, SUELO - muro - techo], [x + w + alero, SUELO - muro]], tejado);
}

function portada({ significa }, ley) {
  const { lienzo, ctx } = lamina(AMARILLO);
  marca(ctx, M, 67, 74);
  extremos(ctx, 'Salió ley', `Ley ${ley.numero}`, M + 92, W - M, 116, TINTA);
  escribir(ctx, significa, M, 172, TINTA, { ancho: W - 2 * M, alto: 420, max: 128, min: 70, fuente: 'Archivo900', ls: -0.035, lh: 0.98 });
  calle(ctx);
  arbol(ctx, W);

  // Ampliación a medio hacer: pies derechos, vigas y techo de zinc.
  const ex = 580, ew = 350, ey = SUELO - 300;
  rect(ctx, ex, ey, ew, 300, '#F3C98F');
  for (let i = 0; i <= 5; i++) rect(ctx, ex + i * (ew - 18) / 5, ey, 18, 300, MADERA);
  rect(ctx, ex, ey + 140, ew, 18, MADERA);
  rect(ctx, ex, SUELO - 18, ew, 18, MADERA);
  poli(ctx, [[ex, ey - 62], [ex + ew + 44, ey - 8], [ex + ew + 44, ey + 20], [ex, ey + 20]], ZINC);

  casa(ctx, 130, 470, 330, 210);
  ventana(ctx, 190, SUELO - 255, 130, 120);
  puerta(ctx, 420, 116, 230, AZUL);

  // Escalera apoyada en la ampliación.
  ctx.strokeStyle = TINTA; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(770, SUELO - 4); ctx.lineTo(820, ey - 60); ctx.moveTo(846, SUELO - 4); ctx.lineTo(896, ey - 60);
  for (let i = 1; i < 8; i++) { const y = SUELO - 4 - i * 45, d = (i * 45) / 356 * 50; ctx.moveTo(770 + d, y); ctx.lineTo(846 + d, y); }
  ctx.stroke(); ctx.lineCap = 'butt';

  extremos(ctx, 'Qué cambia', '', M, 0, H - 76, BLANCO, 42);
  flecha(ctx, W - M, H - 90, BLANCO);
  return lienzo;
}

function cambios({ titulo, filas, pie }) {
  const { lienzo, ctx } = lamina('#CDE9F6');
  escribir(ctx, titulo, M, 64, TINTA, { ancho: W - 2 * M, alto: 110, max: 100, min: 60, fuente: 'Archivo900', ls: -0.035, lh: 1 });
  const tabla = filas.slice(0, -1), area = filas.at(-1);
  const y0 = 196, alto = 164;
  tabla.forEach((f, i) => {
    const y = y0 + i * alto;
    rect(ctx, M, y, W - 2 * M, 4, TINTA);
    escribir(ctx, f.texto, M, y + 18, TINTA, { ancho: W - 2 * M, alto: 48, max: 36, min: 30, fuente: 'Archivo600' });
    const a = medir(ctx, f.antes, { ancho: 330, alto: 70, max: 54, min: 36, fuente: 'Archivo600', ls: -0.01, lh: 1.1 });
    const v = medir(ctx, f.valor, { ancho: 500, alto: 84, max: 78, min: 48, fuente: 'Archivo900', ls: -0.03, lh: 1 });
    const cy = y + 110;
    pintar(ctx, a, M, cy - a.alto / 2, '#4A5A66');
    // Flecha corta entre el valor anterior y el nuevo.
    fijar(ctx, a.tam, a.fuente, a.ls);
    const fx = M + ctx.measureText(a.lineas[0]).width + 20, fin = W - M - 524;
    rect(ctx, fx, cy - 3, fin - fx - 10, 6, ROJO);
    poli(ctx, [[fin - 22, cy - 15], [fin, cy], [fin - 22, cy + 15]], ROJO);
    pintar(ctx, v, W - M - 500, cy - v.alto / 2, TINTA);
  });

  calle(ctx);
  arbol(ctx, 0); arbol(ctx, W);
  // Dos casas iguales con el área a escala: el lado crece según la raíz.
  const m2 = (t) => Number(t.replace(/[^\d]/g, ''));
  const wg = 390, k = Math.sqrt(m2(area.antes) / m2(area.valor));
  [[area.antes, 'Antes', 130, wg * k, k, GRIS, '#7C8A94'], [area.valor, 'Ahora', 580, wg, 1, MURO, ROJO]].forEach(([t, rot, x, w, e, color, tejado]) => {
    casa(ctx, x, w, 220 * e, 150 * e, { color, tejado, alero: 26 * e });
    ctx.textAlign = 'center';
    const r = medir(ctx, rot, { ancho: w, alto: 60, max: 36, min: 30, fuente: 'Archivo700' });
    const n = medir(ctx, t, { ancho: w - 30, alto: 110, max: Math.round(100 * e), min: 50, fuente: 'Archivo900', ls: -0.03, lh: 1 });
    const yt = SUELO - 220 * e + (220 * e - r.alto - n.alto) / 2;
    pintar(ctx, r, x + w / 2, yt, TINTA);
    pintar(ctx, n, x + w / 2, yt + r.alto, TINTA);
    ctx.textAlign = 'left';
  });
  const rot = medir(ctx, area.texto, { ancho: 420, alto: 100, max: 36, min: 30, fuente: 'Archivo600', lh: 1.15 });
  rect(ctx, M, y0 + 3 * alto, W - 2 * M, 4, TINTA);
  pintar(ctx, rot, M, y0 + 3 * alto + 18, TINTA);
  escribir(ctx, pie, M, SUELO + 42, BLANCO, { ancho: W - 2 * M, alto: 120, max: 38, min: 30, fuente: 'Archivo500', lh: 1.3 });
  return lienzo;
}

function aplica({ titulo, bloques, pie }) {
  const { lienzo, ctx } = lamina('#FF9A6B');
  calle(ctx);
  arbol(ctx, 0); arbol(ctx, W);
  // Una fachada grande: el título va en el techo y cada respuesta en una ventana.
  const x = 70, w = W - 140, ym = 400;
  rect(ctx, x, ym, w, SUELO - ym, MURO);
  poli(ctx, [[10, ym], [230, 90], [W - 230, 90], [W - 10, ym]], AZUL);
  ctx.textAlign = 'center';
  const t = medir(ctx, titulo, { ancho: 660, alto: 130, max: 104, min: 64, fuente: 'Archivo900', ls: -0.035, lh: 1 });
  pintar(ctx, t, W / 2, 90 + (ym - 90 - t.alto) / 2 + 10, BLANCO);
  ctx.textAlign = 'left';
  const sep = 60, alto = (SUELO - ym - 50 - sep * bloques.length) / bloques.length;
  bloques.forEach((b, i) => {
    const y = ym + 50 + i * (alto + sep), si = i === 0;
    rect(ctx, x + 50, y, w - 100, alto, si ? AMARILLO : '#CDE9F6');
    ctx.strokeStyle = TINTA; ctx.lineWidth = 12;
    ctx.strokeRect(x + 50, y, w - 100, alto);
    rect(ctx, x + 28, y + alto, w - 56, 18, TINTA);
    const an = w - 100 - 90;
    const bt = medir(ctx, b.titulo, { ancho: an, alto: 90, max: 78, min: 50, fuente: 'Archivo900', ls: -0.03, lh: 1 });
    const bx = medir(ctx, b.texto, { ancho: an, alto: alto - 60 - bt.alto - 14, max: 46, min: 34, fuente: 'Archivo600', lh: 1.2 });
    const yt = y + (alto - bt.alto - 14 - bx.alto) / 2;
    pintar(ctx, bt, x + 95, yt, TINTA);
    pintar(ctx, bx, x + 95, yt + bt.alto + 14, TINTA);
  });
  escribir(ctx, pie, M, SUELO + 42, BLANCO, { ancho: W - 2 * M, alto: 120, max: 38, min: 30, fuente: 'Archivo500', lh: 1.3 });
  return lienzo;
}

function fuente(ley) {
  const { lienzo, ctx } = lamina(NOCHE);
  const uno = { ancho: W - 2 * M, alto: 200, min: 30 };
  ctx.fillStyle = AMARILLO;
  ctx.beginPath(); ctx.arc(900, 330, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = NOCHE;
  ctx.beginPath(); ctx.arc(872, 312, 56, 0, Math.PI * 2); ctx.fill();
  escribir(ctx, 'Léela tú también', M, 64, BLANCO, { ...uno, max: 118, fuente: 'Archivo900', ls: -0.04, lh: 1 });
  escribir(ctx, 'Busca este número en bcn.cl/leychile', M, 200, AMARILLO, { ...uno, max: 42, fuente: 'Archivo700' });
  calle(ctx);
  arbol(ctx, 0, '#0B3A3A');
  // La numeración de la casa es el número de la ley.
  const x = 130, w = 820, ym = 560;
  rect(ctx, x, ym, w, SUELO - ym, '#F4D9B0');
  poli(ctx, [[60, ym], [W / 2, 300], [W - 60, ym]], ROJO);
  rect(ctx, 200, 620, 680, 210, TINTA, 26);
  ctx.strokeStyle = BLANCO; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(214, 634, 652, 182, 16); ctx.stroke();
  ctx.textAlign = 'center';
  const n = medir(ctx, ley.numero, { ancho: 600, alto: 170, max: 168, min: 90, fuente: 'Archivo900', ls: -0.03, lh: 0.95 });
  pintar(ctx, n, W / 2, 725 - n.alto / 2, BLANCO);
  ctx.textAlign = 'left';
  puerta(ctx, 200, 170, 290, AZUL);
  const fecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${ley.publicada}T00:00:00Z`));
  const cx = 420;
  escribir(ctx, 'Publicada en el Diario Oficial', cx, 880, TINTA, { ancho: 480, alto: 50, max: 34, min: 28, fuente: 'Archivo600' });
  escribir(ctx, fecha, cx, 922, TINTA, { ancho: 480, alto: 70, max: 48, min: 34, fuente: 'Archivo800', ls: -0.02 });
  escribir(ctx, 'Compártela con quien la necesite', cx, 1012, TINTA, { ancho: 480, alto: 110, max: 40, min: 32, fuente: 'Archivo700', lh: 1.15 });
  escribir(ctx, 'Resumen hecho a partir del texto oficial. No reemplaza la ley ni es asesoría legal.', M, SUELO + 42, BLANCO, { ancho: W - 2 * M, alto: 120, max: 38, min: 30, fuente: 'Archivo500', lh: 1.3 });
  return lienzo;
}

export const laminasCasa = (ley) => [portada(ley.portada, ley), cambios(ley.cambios), aplica(ley.aplica), fuente(ley)];
