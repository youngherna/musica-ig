import { readFileSync } from 'node:fs';

export const leerConfig = () => JSON.parse(readFileSync('config.json', 'utf8'));
