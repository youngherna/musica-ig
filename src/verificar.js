// Comprueba la conexión con Instagram, sin publicar nada.
import { leerConfig } from './config.js';
import { miCuenta } from './instagram.js';

console.log(`Conectado a Instagram como @${(await miCuenta(leerConfig().usuario)).username}`);
