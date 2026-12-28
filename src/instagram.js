// API de Instagram con inicio de sesión de Facebook.
const API = process.env.IG_API ?? 'https://graph.facebook.com';
const VERSION = process.env.IG_VERSION ?? 'v27.0';
const PAUSA = Number(process.env.IG_PAUSA_MS ?? 15_000);

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Error en el que la publicación pudo haber salido igual: no se debe reintentar solo. */
export class ResultadoIncierto extends Error {}

async function llamar(ruta, params = {}, metodo = 'GET') {
  const token = process.env.IG_TOKEN;
  if (!token) throw new Error('Falta IG_TOKEN');
  const datos = new URLSearchParams(params);
  const url = `${API}/${VERSION}/${ruta}${metodo === 'GET' ? `?${datos}` : ''}`;
  const r = await fetch(url, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}` },
    body: metodo === 'GET' ? undefined : datos,
    signal: AbortSignal.timeout(60_000),
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || cuerpo.error) {
    const e = cuerpo.error ?? {};
    throw new Error(`Instagram respondió ${r.status}: ${e.error_user_msg ?? e.message ?? 'sin detalle'} (código ${e.code ?? '-'}/${e.error_subcode ?? '-'})`);
  }
  return cuerpo;
}

/** Cuenta de Instagram del token, sea de página (no vence) o de usuario. */
export async function miCuenta(usuario = '') {
  const campos = 'instagram_business_account{id,username}';
  // "me" es la página con un token de página; con uno de usuario ese campo no existe y se listan sus páginas.
  const pagina = await llamar('me', { fields: campos }).catch(() => ({}));
  const paginas = pagina.instagram_business_account ? [pagina] : (await llamar('me/accounts', { fields: campos })).data ?? [];
  const cuentas = paginas.map((p) => p.instagram_business_account).filter(Boolean);
  const buscado = usuario.replace(/^@/, '').toLowerCase();
  const cuenta = buscado ? cuentas.find((c) => c.username?.toLowerCase() === buscado) : cuentas[0];
  if (!cuenta) {
    throw new Error(buscado && cuentas.length
      ? `El token no tiene acceso a @${buscado}`
      : 'El token no ve ninguna cuenta de Instagram. ¿Está vinculada a tu página de Facebook?');
  }
  if (!buscado && cuentas.length > 1) throw new Error('El token ve varias cuentas: indica "usuario" en config.json');
  return cuenta;
}

const estadoDe = async (id) => (await llamar(id, { fields: 'status_code' })).status_code;

async function esperarListo(contenedor) {
  for (let intento = 0; ; intento++) {
    const estado = await estadoDe(contenedor);
    if (estado === 'FINISHED') return;
    if (estado !== 'IN_PROGRESS') throw new Error(`Instagram no pudo procesar la imagen (${estado})`);
    if (intento >= 20) throw new Error('Instagram tardó demasiado en procesar la imagen');
    await esperar(PAUSA);
  }
}

async function publicarContenedor(cuenta, contenedor) {
  await esperarListo(contenedor);
  let id;
  for (let intento = 0; ; intento++) {
    try {
      ({ id } = await llamar(`${cuenta.id}/media_publish`, { creation_id: contenedor }, 'POST'));
      break;
    } catch (error) {
      // A veces la respuesta falla aunque el post haya salido: se confirma antes de darlo por perdido.
      const estado = await estadoDe(contenedor).catch(() => 'desconocido');
      if (estado === 'PUBLISHED') return {};
      // 2207027: Instagram lo rechazó porque aún lo procesa. Es el único caso en que es seguro reintentar.
      const enProceso = error.message.includes('/2207027)') && ['IN_PROGRESS', 'FINISHED'].includes(estado);
      if (!enProceso || intento >= 10) throw new ResultadoIncierto(`${error.message}. Estado: ${estado}`);
      await esperar(PAUSA);
    }
  }
  const enlace = await llamar(id, { fields: 'permalink' }).then((r) => r.permalink, () => undefined);
  return { id, enlace };
}

/** imagenes: [{ url, alt }], de 2 a 10. */
export async function publicarCarrusel({ cuenta, imagenes, texto }) {
  const hijos = [];
  for (const { url, alt } of imagenes) {
    const { id } = await llamar(`${cuenta.id}/media`, { image_url: url, alt_text: alt, is_carousel_item: 'true' }, 'POST');
    hijos.push(id);
  }
  for (const id of hijos) await esperarListo(id);
  const { id } = await llamar(`${cuenta.id}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), caption: texto }, 'POST');
  return publicarContenedor(cuenta, id);
}
