// Genera en vista/ la imagen y el texto de cada canción sin publicar. No toca Instagram.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { armarTexto, leerCanciones, leerConfig } from './lib.js';
import { crearImagen } from './imagen.js';

const config = leerConfig();
const cola = leerCanciones().filter((c) => c.estado !== 'publicado');
rmSync('vista', { recursive: true, force: true });
mkdirSync('vista');
for (const [i, c] of cola.entries()) {
  const n = String(i + 1).padStart(2, '0');
  writeFileSync(`vista/${n}.jpg`, await crearImagen(c, { ...config, textoEnImagen: config.textoEnImagen || !c.portada }));
  writeFileSync(`vista/${n}.txt`, armarTexto(c, config) + '\n');
  console.log(`${n} [${c.estado}] ${c.cancion} · ${c.artista}`);
}
console.log(`${cola.length} vista(s) previa(s) en la carpeta vista/`);
