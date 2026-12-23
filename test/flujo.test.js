import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { armarTexto, fechaLocal, validar } from '../src/lib.js';
import { crearImagen } from '../src/imagen.js';

const config = { hashtags: ['#música'] };
const base = { cancion: 'Canción', artista: 'Artista', comentario: 'Buena.', hashtags: [] };

test('usa la fecha de Chile, no la de UTC', () => {
  assert.equal(fechaLocal('America/Santiago', new Date('2026-12-24T01:00:00Z')), '2026-12-23');
});

test('valida y arma el texto', () => {
  assert.equal(validar([{ ...base, estado: 'listo' }], config).length, 1);
  assert.equal(validar([{ artista: 'X', estado: 'aprobado' }], config).length, 1);
  assert.equal(armarTexto(base, config), 'Canción · Artista\n\nBuena.\n\n#música');
});

test('la imagen es un JPEG y no cambia entre ejecuciones', async () => {
  const a = await crearImagen(base);
  assert.equal(a.subarray(0, 3).toString('hex'), 'ffd8ff');
  assert.ok(a.equals(await crearImagen(base)));
});

test('álbum y portada', async () => {
  assert.match(armarTexto({ ...base, album: 'Disco' }, config), /^Canción · Artista\nÁlbum: Disco\n\n/);
  const con = (portada) => validar([{ ...base, portada, estado: 'aprobado' }], config).length;
  assert.equal(con(''), 0);
  assert.equal(con('portadas/no-existe.jpg'), 1);
  assert.equal(con('../secreto.jpg'), 1);
  const dir = mkdtempSync(join(tmpdir(), 'ig-'));
  writeFileSync(join(dir, 'p.jpg'), await crearImagen({ cancion: 'X', artista: 'Y' }));
  const conPortada = await crearImagen({ ...base, portada: join(dir, 'p.jpg') });
  assert.ok(!conPortada.equals(await crearImagen(base)));
});

/** Corre preparar.js y publicar.js contra un Instagram simulado. */
async function correr({ tokenDePagina = false, procesado = 'FINISHED', publicar = 200, final = 'FINISHED' } = {}) {
  const llamadas = [];
  let intentoPublicar = false;
  const servidor = createServer((req, res) => {
    let cuerpo = '';
    req.on('data', (d) => (cuerpo += d)).on('end', () => {
      const responder = (codigo, datos) => res.writeHead(codigo, { 'Content-Type': 'application/json' }).end(JSON.stringify(datos));
      if (req.method === 'HEAD') return res.writeHead(200).end();
      const ruta = req.url.split('?')[0];
      llamadas.push({ ruta, auth: req.headers.authorization, cuerpo: Object.fromEntries(new URLSearchParams(cuerpo)) });
      if (ruta.endsWith('/me')) {
        return tokenDePagina
          ? responder(200, { id: '1', instagram_business_account: { id: '99', username: 'prueba' } })
          : responder(400, { error: { message: 'campo inexistente', code: 100 } });
      }
      if (ruta.endsWith('/me/accounts')) return responder(200, { data: [{ id: '1' }, { instagram_business_account: { id: '99', username: 'prueba' } }] });
      if (ruta.endsWith('/99/media')) return responder(200, { id: '555' });
      if (ruta.endsWith('/555')) return responder(200, { status_code: intentoPublicar ? final : procesado });
      if (ruta.endsWith('/777')) return responder(200, { permalink: 'https://instagram.test/p/1' });
      if (ruta.endsWith('/99/media_publish')) {
        intentoPublicar = true;
        return responder(publicar, publicar === 200 ? { id: '777' } : { error: { message: 'falla', code: 2 } });
      }
      responder(404, {});
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${servidor.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'ig-'));
  const ruta = join(dir, 'canciones.json');
  writeFileSync(ruta, JSON.stringify([{ ...base, estado: 'aprobado' }]));
  copyFileSync('config.json', join(dir, 'config.json'));
  const env = { ...process.env, RUTA_CANCIONES: ruta, IG_API: url, URL_BASE: url, IG_TOKEN: 'tk', IG_PAUSA_MS: '1', PAUSA_IMAGEN_MS: '1', GITHUB_OUTPUT: join(dir, 'out') };
  const ejecutar = (archivo) => new Promise((ok) =>
    execFile(process.execPath, [resolve(archivo)], { env, cwd: dir }, (e, _, err) => ok({ codigo: e?.code ?? 0, err })));
  const preparar = await ejecutar('src/preparar.js');
  assert.equal(preparar.codigo, 0, preparar.err);
  const hayPost = readFileSync(join(dir, 'out'), 'utf8').includes('hay_post=true');
  const codigo = hayPost ? (await ejecutar('src/publicar.js')).codigo : null;
  servidor.close();
  return { codigo, dir, llamadas, cancion: JSON.parse(readFileSync(ruta, 'utf8'))[0] };
}

test('publica la imagen', async () => {
  const { codigo, dir, llamadas, cancion } = await correr();
  assert.equal(codigo, 0);
  assert.equal(cancion.estado, 'publicado');
  assert.equal(cancion.enlace, 'https://instagram.test/p/1');
  const { auth, cuerpo } = llamadas.find((l) => l.ruta.endsWith('/99/media'));
  assert.equal(auth, 'Bearer tk');
  assert.match(cuerpo.image_url, /\/publicaciones\/.+\.jpg$/);
  assert.match(cuerpo.caption, /^Canción · Artista/);
  assert.ok(existsSync(join(dir, cancion.imagen)));
});

test('funciona con un token de página', async () => {
  const { llamadas, cancion } = await correr({ tokenDePagina: true });
  assert.equal(cancion.estado, 'publicado');
  assert.ok(!llamadas.some((l) => l.ruta.endsWith('/me/accounts')));
});

test('si Instagram rechaza la imagen, queda fallida y no publica', async () => {
  const { codigo, llamadas, cancion } = await correr({ procesado: 'ERROR' });
  assert.equal(codigo, 1);
  assert.equal(cancion.estado, 'fallida');
  assert.ok(!llamadas.some((l) => l.ruta.endsWith('/media_publish')));
});

test('si el resultado es incierto, no reintenta', async () => {
  assert.equal((await correr({ publicar: 500 })).cancion.estado, 'revisar');
});

test('si respondió con error pero sí salió, queda publicado', async () => {
  assert.equal((await correr({ publicar: 500, final: 'PUBLISHED' })).cancion.estado, 'publicado');
});
