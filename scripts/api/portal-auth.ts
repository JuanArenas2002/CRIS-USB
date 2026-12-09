// Autorización del portal administrativo con el IAM del backend de noticias (FastAPI): el navegador ya trae
// su cookie de sesión; aquí se reenvía (solo la cabecera Cookie) a /api/auth/me y /api/auth/me/permissions.
// La cookie nunca se registra ni se devuelve.
import type { Actor } from '../../src/domain/ui-config/ui-config.ts';
import { sameSecret } from './admin-auth.ts';
import type { RequestContext } from './router.ts';

export type PortalPermission = 'portal.view' | 'portal.edit' | 'portal.publish' | 'portal.admin';

/** Actor más los permisos `portal.*` que tiene (para mostrarlos; en la auditoría solo va `{id, name}`). */
export interface PortalUser extends Actor {
  permissions: string[];
}

const BACKEND_TIMEOUT_MS = 5000;
// Cookie legible de CSRF: con prefijo __Host- en producción, csrf_token en desarrollo.
const CSRF_COOKIES = ['__Host-csrf', 'csrf_token'];

function cookieValue(header: string, name: string) {
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/** Doble envío: la cabecera X-CSRF-Token debe ser igual a la cookie legible (comparación en tiempo constante). */
function csrfOk(cookie: string, header: string | string[] | undefined) {
  if (typeof header !== 'string' || header === '') return false;
  return CSRF_COOKIES.some((name) => {
    const value = cookieValue(cookie, name);
    return !!value && sameSecret(header, value);
  });
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Exige sesión del backend de noticias con el permiso pedido. `null` = ya respondió (401, 403 o 502).
 * ponytail: sin caché de sesión (2 peticiones al backend por llamada); cachear por cookie si el volumen lo pide.
 */
export async function requirePortal(
  { ctx, req, send }: RequestContext,
  permission: PortalPermission,
): Promise<PortalUser | null> {
  const cookie = req.headers.cookie ?? '';
  if (!cookie.trim()) {
    send(401, { detail: 'Inicia sesión en el panel.' });
    return null;
  }
  if (req.method !== 'GET' && !csrfOk(cookie, req.headers['x-csrf-token'])) {
    send(403, { detail: 'Token CSRF inválido.' });
    return null;
  }

  const ask = (path: string) =>
    fetch(`${ctx.newsApiUrl}${path}`, {
      headers: { Cookie: cookie, Accept: 'application/json' },
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  let me: Response;
  let perms: Response;
  try {
    [me, perms] = await Promise.all([ask('/api/auth/me'), ask('/api/auth/me/permissions')]);
  } catch {
    send(502, { detail: 'No se pudo verificar la sesión con el servidor de noticias.' });
    return null;
  }
  if (me.status === 401 || perms.status === 401) {
    send(401, { detail: 'Inicia sesión en el panel.' });
    return null;
  }
  let user: unknown;
  let granted: unknown;
  try {
    if (!me.ok || !perms.ok) throw new Error('status');
    [user, granted] = (await Promise.all([me.json(), perms.json()])) as [unknown, unknown];
  } catch {
    send(502, { detail: 'No se pudo verificar la sesión con el servidor de noticias.' });
    return null;
  }
  if (
    !isRecord(user) ||
    typeof user.id !== 'number' ||
    !isRecord(granted) ||
    !Array.isArray(granted.permissions) ||
    !granted.permissions.every((p) => typeof p === 'string')
  ) {
    send(502, { detail: 'No se pudo verificar la sesión con el servidor de noticias.' });
    return null;
  }
  const permissions = (granted.permissions as string[]).filter((p) => p.startsWith('portal.'));
  if (!permissions.includes(permission)) {
    send(403, { detail: `No tienes permiso para esta acción (${permission}).` });
    return null;
  }
  const name = `${String(user.first_name ?? '')} ${String(user.last_name ?? '')}`.trim();
  return { id: user.id, name, permissions };
}
