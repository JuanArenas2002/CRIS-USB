// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { createPublicApi } from './public-api';

const SESSION = 'sid=COOKIE-SECRETA-123';
const CSRF = 'tok-csrf-456';
const COOKIE = `${SESSION}; csrf_token=${CSRF}`;
const ALL = ['portal.view', 'portal.edit', 'portal.publish', 'portal.admin'];

// Backend de noticias simulado: quién es el usuario y qué permisos tiene.
const news = { mode: 'ok' as 'ok' | 'down' | 'anon' | 'bad', permissions: ALL, calls: [] as RequestInit[] };

const newsCall = (input: string, init?: RequestInit) => {
  news.calls.push(init ?? {});
  if (news.mode === 'down') return Promise.reject(new TypeError('fetch failed'));
  if (news.mode === 'anon') return Promise.resolve(Response.json({ detail: 'no' }, { status: 401 }));
  if (input.endsWith('/api/auth/me/permissions'))
    return Promise.resolve(
      news.mode === 'bad'
        ? Response.json({ nope: 1 })
        : Response.json({ permissions: news.permissions, grants: [], names: {} }),
    );
  return Promise.resolve(Response.json({ id: 7, first_name: 'Ana', last_name: 'Pérez', email: 'a@x.co' }));
};
// Metri-K simulado: siempre falla (para la salud de fuentes).
const metrikCall = () => Promise.resolve(Response.json({ message: 'caído' }, { status: 500 }));

let dir = '';
let base = '';
let server: http.Server;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cris-ui-config-'));
  const handler = createPublicApi({
    metrikUrl: 'http://metrik/api',
    newsApiUrl: 'http://news/noticias/',
    photosDir: path.join(dir, 'photos'),
    logosDir: path.join(dir, 'logos'),
    projectPhotosDir: path.join(dir, 'project-photos'),
    centerPasswordsFile: path.join(dir, 'center-passwords.json'),
    sitesFile: path.join(dir, 'center-sites.json'),
    rankingFile: path.join(dir, 'ranking.json'),
    rankingHiddenFile: path.join(dir, 'ranking-hidden.json'),
    publicationsFile: path.join(dir, 'publications.json'),
    uiConfigFile: path.join(dir, 'ui-config.json'),
    adminToken: 'token-admin',
  });
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) =>
    input.startsWith('http://news')
      ? newsCall(input, init)
      : input.startsWith('http://metrik')
        ? metrikCall()
        : realFetch(input, init),
  );
  server = http.createServer((req, res) => void handler(req, res));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
});
beforeEach(() => {
  news.mode = 'ok';
  news.permissions = ALL;
  news.calls = [];
});

interface CallOpts {
  body?: unknown;
  cookie?: string | null;
  csrf?: string | null;
}
const seen: string[] = []; // todo lo que devolvió el servidor: la cookie no debe aparecer
async function call(method: string, p: string, { body, cookie = COOKIE, csrf = CSRF }: CallOpts = {}) {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await realFetch(base + p, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  seen.push(text, JSON.stringify([...res.headers]));
  return { status: res.status, json: text ? (JSON.parse(text) as any) : null, headers: res.headers }; // eslint-disable-line @typescript-eslint/no-explicit-any
}

const DRAFT = {
  components: { 'products.table': { items: ['title', 'year'] } },
  texts: { es: { 'common:loading': 'Un momento…' } },
};

test('GET /api/ui-config sin documento: versión 0 y configuración vacía, con caché pública', async () => {
  const r = await call('GET', '/api/ui-config', { cookie: null });
  expect(r.status).toBe(200);
  expect(r.json).toEqual({ version: 0, config: { components: {}, texts: {} } });
  expect(r.headers.get('cache-control')).toContain('s-maxage');
});

test('/api/portal/* sin cookie → 401; ruta o método desconocido → 404 / 405', async () => {
  for (const [m, p] of [
    ['GET', '/api/portal/config'],
    ['PUT', '/api/portal/config/draft'],
    ['GET', '/api/portal/audit'],
    ['GET', '/api/portal/sources'],
  ] as const) {
    const r = await call(m, p, { cookie: null });
    expect(r.status, `${m} ${p}`).toBe(401);
    expect(r.json).toEqual({ detail: 'Inicia sesión en el panel.' });
  }
  expect((await call('GET', '/api/portal/nada', { cookie: null })).status).toBe(404);
  expect((await call('POST', '/api/portal/config', { cookie: null })).status).toBe(405);
  expect(news.calls).toHaveLength(0);
});

test('sesión rechazada por el backend → 401; backend caído o con contrato roto → 502', async () => {
  news.mode = 'anon';
  expect((await call('GET', '/api/portal/config')).status).toBe(401);
  news.mode = 'down';
  const down = await call('GET', '/api/portal/config');
  expect(down.status).toBe(502);
  expect(down.json).toEqual({ detail: 'No se pudo verificar la sesión con el servidor de noticias.' });
  news.mode = 'bad';
  expect((await call('GET', '/api/portal/config')).status).toBe(502);
});

test('reenvía solo Cookie y Accept al backend de noticias', async () => {
  await call('GET', '/api/portal/config');
  expect(news.calls).toHaveLength(2);
  for (const c of news.calls) {
    const h = c.headers as Record<string, string>;
    expect(Object.keys(h).sort()).toEqual(['Accept', 'Cookie']);
    expect(h.Cookie).toBe(COOKIE);
  }
});

test('sin permiso → 403 con el nombre del permiso; sin CSRF válido → 403', async () => {
  news.permissions = ['portal.view'];
  const r = await call('PUT', '/api/portal/config/draft', { body: { version: 0, draft: DRAFT } });
  expect(r.status).toBe(403);
  expect(r.json).toEqual({ detail: 'No tienes permiso para esta acción (portal.edit).' });
  expect((await call('GET', '/api/portal/config')).status).toBe(200); // portal.view basta para leer

  news.permissions = ALL;
  const noHeader = await call('PUT', '/api/portal/config/draft', {
    csrf: null,
    body: { version: 0, draft: DRAFT },
  });
  expect(noHeader.status).toBe(403);
  expect(noHeader.json).toEqual({ detail: 'Token CSRF inválido.' });
  const wrong = await call('PUT', '/api/portal/config/draft', {
    csrf: 'otro',
    body: { version: 0, draft: DRAFT },
  });
  expect(wrong.status).toBe(403);
  // La cookie de producción también vale (__Host-csrf).
  const prod = await call('GET', '/api/portal/config', { cookie: `${SESSION}; __Host-csrf=${CSRF}` });
  expect(prod.status).toBe(200);
});

test('flujo completo: borrador, 409, 400, publicar, sin cambios, rollback, descartar, auditoría y sin fugas', async () => {
  // Borrador válido
  const put = await call('PUT', '/api/portal/config/draft', { body: { version: 0, draft: DRAFT } });
  expect(put.status).toBe(200);
  expect(put.json.version).toBe(1);
  expect(put.json.draft).toEqual(DRAFT);
  expect(put.json.user).toEqual({ id: 7, name: 'Ana Pérez', permissions: ALL });
  expect(put.headers.get('cache-control')).toBe('no-store');

  const got = await call('GET', '/api/portal/config');
  expect(got.json.draft).toEqual(DRAFT);
  expect(got.json.published).toEqual({ components: {}, texts: {} });
  expect(got.json.history).toEqual([]);

  // Aún no es público
  expect((await call('GET', '/api/ui-config', { cookie: null })).json).toEqual({
    version: 1,
    config: { components: {}, texts: {} },
  });

  // Versión vieja → 409; config inválida → 400
  const stale = await call('PUT', '/api/portal/config/draft', { body: { version: 0, draft: DRAFT } });
  expect(stale.status).toBe(409);
  expect(stale.json).toEqual({
    detail: 'La configuración cambió mientras editabas. Recarga para ver la versión actual.',
    version: 1,
  });
  const bad = await call('PUT', '/api/portal/config/draft', {
    body: { version: 1, draft: { components: { 'products.table': { items: ['title', 'foo'] } }, texts: {} } },
  });
  expect(bad.status).toBe(400);
  expect(bad.json.detail).toBe('Configuración inválida.');
  expect(bad.json.errors.join(' ')).toContain('foo');
  expect((await call('PUT', '/api/portal/config/draft', { body: { version: 'x' } })).status).toBe(400);

  // Publicar
  const pub = await call('PUT', '/api/portal/config/published', { body: { version: 1 } });
  expect(pub.status).toBe(200);
  expect(pub.json.version).toBe(2);
  expect(pub.json.published).toEqual(DRAFT);
  expect(pub.json.publishedBy).toBe('Ana Pérez');
  expect(pub.json.history).toEqual([
    { version: 2, publishedAt: expect.any(String), publishedBy: 'Ana Pérez' },
  ]);
  expect((await call('GET', '/api/ui-config', { cookie: null })).json).toEqual({ version: 2, config: DRAFT });

  // Publicar sin cambios → 400
  const nothing = await call('PUT', '/api/portal/config/published', { body: { version: 2 } });
  expect(nothing.status).toBe(400);
  expect(nothing.json).toEqual({ detail: 'No hay cambios para publicar.' });

  // Rollback a una versión inexistente → 404; publicar exige portal.publish
  const missing = await call('PUT', '/api/portal/config/rollback', { body: { version: 2, to: 99 } });
  expect(missing.status).toBe(404);
  expect(missing.json).toEqual({ detail: 'Versión no encontrada.' });
  news.permissions = ['portal.view', 'portal.edit'];
  expect((await call('PUT', '/api/portal/config/published', { body: { version: 2 } })).status).toBe(403);
  expect((await call('DELETE', '/api/portal/config/draft?version=2')).status).toBe(403);
  news.permissions = ALL;

  // Editar de nuevo y descartar → vuelve a lo publicado
  const edit = await call('PUT', '/api/portal/config/draft', {
    body: { version: 2, draft: { components: {}, texts: {} } },
  });
  expect(edit.json.draft).toEqual({ components: {}, texts: {} });
  const discarded = await call('DELETE', '/api/portal/config/draft?version=3');
  expect(discarded.status).toBe(200);
  expect(discarded.json.draft).toEqual(DRAFT);
  expect((await call('DELETE', '/api/portal/config/draft?version=3')).status).toBe(409);
  expect((await call('DELETE', '/api/portal/config/draft')).status).toBe(400);

  // Rollback a la versión publicada 2
  const rb = await call('PUT', '/api/portal/config/rollback', { body: { version: 4, to: 2 } });
  expect(rb.status).toBe(200);
  expect(rb.json.version).toBe(5);

  // Auditoría: nombre del actor, filtros y paginación
  const all = await call('GET', '/api/portal/audit');
  expect(all.status).toBe(200);
  expect(all.json.page).toBe(1);
  expect(all.json.items[0].actor).toEqual({ id: 7, name: 'Ana Pérez' });
  expect(all.json.items[0].action).toBe('draft.rollback');
  const total = all.json.total as number;
  expect(total).toBeGreaterThanOrEqual(5);

  const pages = await call('GET', '/api/portal/audit?size=2&page=2');
  expect(pages.json.items).toHaveLength(2);
  expect(pages.json.pages).toBe(Math.ceil(total / 2));
  expect(pages.json.items[0]).toEqual(all.json.items[2]);
  expect((await call('GET', '/api/portal/audit?size=5000')).json.items.length).toBe(total);

  const onlyPublish = await call('GET', '/api/portal/audit?action=publish');
  expect(onlyPublish.json.total).toBe(1);
  const byTarget = await call('GET', '/api/portal/audit?q=PRODUCTS.TABLE');
  expect(byTarget.json.total).toBeGreaterThan(0);
  expect(byTarget.json.items.every((e: { target: string }) => e.target.includes('products.table'))).toBe(
    true,
  );
  expect((await call('GET', '/api/portal/audit?q=pérez')).json.total).toBe(total);
  expect((await call('GET', '/api/portal/audit?q=nadie')).json.total).toBe(0);

  // La cookie del usuario nunca sale en ninguna respuesta
  for (const text of seen) {
    expect(text).not.toContain('COOKIE-SECRETA-123');
    expect(text).not.toContain(CSRF);
  }
});

test('cuerpo de más de 256 KB → 413', async () => {
  const big = {
    version: 0,
    draft: { components: {}, texts: { es: { 'common:loading': 'x'.repeat(300 * 1024) } } },
  };
  const r = await call('PUT', '/api/portal/config/draft', { body: big });
  expect(r.status).toBe(413);
});

test('/api/portal/sources refleja un fallo de Metri-K simulado', async () => {
  const fail = await call('GET', '/api/groups', { cookie: null });
  expect(fail.status).toBe(502);
  const r = await call('GET', '/api/portal/sources');
  expect(r.status).toBe(200);
  const groups = r.json.sources['metrik:groups'];
  expect(groups.errorCount).toBeGreaterThanOrEqual(1);
  expect(groups.okCount).toBe(0);
  expect(groups.lastError).toEqual(expect.any(String));
  expect(groups.lastErrorAt).toEqual(expect.any(String));
  expect(groups.lastOkAt).toBeNull();
  expect(groups.lastMs).toEqual(expect.any(Number));
});
