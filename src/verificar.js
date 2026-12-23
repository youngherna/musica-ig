// Comprueba la lista y la conexión con Instagram, sin publicar nada.
import { leerCanciones, leerConfig } from './lib.js';
import { miCuenta } from './instagram.js';

leerCanciones();
console.log(`Conectado a Instagram como @${(await miCuenta(leerConfig().usuario)).username}`);
