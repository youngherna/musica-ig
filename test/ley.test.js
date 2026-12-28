import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { validarLey } from '../src/ley.js';
import { crearLaminas, describirLaminas } from '../src/ley-imagen.js';

const ley = { ...JSON.parse(readFileSync('leyes/21858.json', 'utf8')), estado: 'aprobado' };
for (const c of ['imagenes', 'idInstagram', 'enlace', 'error']) delete ley[c];
export const portadas = [
  ley.portada,
  { tipo: 'cifra', cifra: '40', titular: 'horas de trabajo a la semana, como máximo', detalle: 'Hoy el tope es 42 y baja a 40 en abril de 2028.' },
  { tipo: 'cifra', cifra: '1.000 UTM', titular: 'puede llegar a costar la multa', detalle: 'Antes no había sanción.' },
  { tipo: 'antes-hoy', titular: 'La semana de trabajo se acorta', antes: { valor: '45', unidad: 'horas a la semana', nota: 'Hasta abril de 2024' }, hoy: { valor: '42', unidad: 'horas a la semana', nota: 'Baja a 40 en abril de 2028' } },
  { tipo: 'pregunta', pregunta: '¿Cuántas horas puede pedirte tu jefe a la semana?', opciones: ['45', '42', '40'], pie: 'La respuesta cambió. Desliza' },
];

test('todas las portadas se validan y dibujan', async () => {
  for (const portada of portadas) {
    const l = { ...ley, portada };
    assert.deepEqual(validarLey(l, '21858.json'), []);
    const laminas = await crearLaminas(l);
    assert.equal(laminas.length, 4);
    assert.ok(describirLaminas(l).every((t) => t && !t.includes('undefined')));
  }
});

test('detecta errores y textos que no caben', async () => {
  assert.equal(validarLey({ ...ley, url: 'https://otra.cl' }, '21858.json').length, 2);
  assert.equal(validarLey({ ...ley, portada: { ...ley.portada, destacado: 'inventado' } }, '21858.json').length, 1);
  await assert.rejects(async () => crearLaminas({ ...ley, portada: { ...ley.portada, significa: 'largo '.repeat(60) } }), /demasiado largo/);
});

async function correr(publicacion = 200, rechazos = 0) {
  const llamadas = [];
  let n = 0, intentos = 0;
  const s = createServer((q, r) => {
    let b = '';
    q.on('data', (d) => (b += d)).on('end', () => {
      const fin = (c, o) => r.writeHead(c).end(JSON.stringify(o));
      if (q.method === 'HEAD') return r.writeHead(200).end();
      const ruta = q.url.split('?')[0];
      if (ruta.endsWith('/me')) return fin(200, { instagram_business_account: { id: '99', username: 'x' } });
      if (ruta.endsWith('/99/media')) { llamadas.push(Object.fromEntries(new URLSearchParams(b))); return fin(200, { id: `c${++n}` }); }
      if (ruta.endsWith('/media_publish') && ++intentos <= rechazos) return fin(400, { error: { message: 'no está listo', code: 9007, error_subcode: 2207027 } });
      if (ruta.endsWith('/media_publish')) return fin(publicacion, publicacion === 200 ? { id: 'p1' } : { error: { message: 'x' } });
      if (ruta.endsWith('/p1')) return fin(200, { permalink: 'https://instagram.test/p/1' });
      fin(200, { status_code: 'FINISHED' });
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${s.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'ley-'));
  mkdirSync(join(dir, 'leyes'));
  writeFileSync(join(dir, 'leyes/21858.json'), JSON.stringify(ley));
  copyFileSync('config.json', join(dir, 'config.json'));
  const env = { ...process.env, IG_API: url, URL_BASE: url, IG_TOKEN: 't', IG_PAUSA_MS: '1', PAUSA_IMAGEN_MS: '1' };
  for (const c of ['preparar', 'publicar']) await new Promise((ok) => execFile(process.execPath, [resolve('src/ley.js'), c], { env, cwd: dir }, ok));
  s.close();
  return { llamadas, intentos, final: JSON.parse(readFileSync(join(dir, 'leyes/21858.json'), 'utf8')) };
}

test('publica el carrusel en orden', async () => {
  const { llamadas, final } = await correr();
  assert.equal(final.estado, 'publicado');
  assert.equal(final.enlace, 'https://instagram.test/p/1');
  assert.equal(llamadas.length, 5);
  assert.ok(llamadas.slice(0, 4).every((l, i) => l.is_carousel_item === 'true' && l.alt_text && l.image_url.endsWith(`-${i + 1}.jpg`)));
  assert.equal(llamadas[4].media_type, 'CAROUSEL');
  assert.equal(llamadas[4].children, 'c1,c2,c3,c4');
});

test('un resultado incierto no se reintenta', async () => {
  const { intentos, final } = await correr(500);
  assert.equal(final.estado, 'revisar');
  assert.equal(intentos, 1);
});

test('espera y reintenta si Instagram aún procesa el carrusel', async () => {
  const { llamadas, intentos, final } = await correr(200, 2);
  assert.equal(final.estado, 'publicado');
  assert.equal(intentos, 3);
  assert.equal(llamadas.length, 5);
});
