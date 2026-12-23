// Cambia un token corto del Explorador por el token de la página, que no tiene fecha de vencimiento,
// y lo guarda como secreto IG_TOKEN en GitHub. Las claves no se muestran ni se guardan en archivos.
import { spawnSync } from 'node:child_process';

const API = `${process.env.IG_API ?? 'https://graph.facebook.com'}/${process.env.IG_VERSION ?? 'v27.0'}`;

function preguntarOculto(texto) {
  return new Promise((ok, mal) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return mal(new Error('Ejecuta este comando directamente en la terminal'));
    stdout.write(texto);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    let valor = '';
    const leer = (datos) => {
      for (const c of datos.replace(/\x1b\[20[01]~/g, '')) {
        if (c === '\u0003') process.exit(130);
        if (c === '\r' || c === '\n') {
          stdin.off('data', leer).setRawMode(false).pause();
          stdout.write('\n');
          return ok(valor.trim());
        }
        valor = c === '\u007f' ? valor.slice(0, -1) : valor + c;
      }
    };
    stdin.on('data', leer).resume();
  });
}

async function pedir(ruta, datos) {
  // Por POST, para que las claves no queden en la dirección.
  const r = await fetch(`${API}/${ruta}`, { method: 'POST', body: new URLSearchParams(datos) });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || cuerpo.error) throw new Error(`Meta respondió: ${cuerpo.error?.message ?? r.status}`);
  return cuerpo;
}

try {
  if (spawnSync('gh', ['auth', 'status'], { stdio: 'ignore' }).status !== 0) throw new Error('Primero inicia sesión con: gh auth login');
  const client_id = await preguntarOculto('Identificador de la app: ');
  const client_secret = await preguntarOculto('Clave secreta de la app: ');
  const fb_exchange_token = await preguntarOculto('Token del Explorador: ');

  const { access_token } = await pedir('oauth/access_token', { grant_type: 'fb_exchange_token', client_id, client_secret, fb_exchange_token });
  const { data = [] } = await pedir('me/accounts', { method: 'get', access_token, fields: 'name,access_token,instagram_business_account{username}' });
  const paginas = data.filter((p) => p.instagram_business_account && p.access_token);
  if (paginas.length !== 1) throw new Error(`Se esperaba una página con Instagram y hay ${paginas.length}`);

  const [pagina] = paginas;
  const { status } = spawnSync('gh', ['secret', 'set', 'IG_TOKEN'], { input: pagina.access_token, stdio: ['pipe', 'ignore', 'inherit'] });
  if (status !== 0) throw new Error('No se pudo guardar el secreto en GitHub');
  console.log(`Listo: token de "${pagina.name}" (@${pagina.instagram_business_account.username}) guardado en GitHub`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
