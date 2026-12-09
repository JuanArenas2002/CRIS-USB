import { afterEach, vi } from 'vitest';
import { EMPTY_CONFIG } from '@/domain/ui-config/ui-config';
import { ApiError } from '@/infrastructure/http/api-client';
import { setCsrf } from '@/infrastructure/news/news-http';
import { portalApi, publishedConfigSource } from './ui-config-api';

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
}
afterEach(() => vi.unstubAllGlobals());

const doc = {
  version: 3,
  draft: EMPTY_CONFIG,
  published: EMPTY_CONFIG,
  publishedAt: null,
  publishedBy: null,
  history: [],
  user: { id: 1, name: 'Ana', permissions: ['portal'] },
};

test('config pública: devuelve la config y la valida', async () => {
  const cfg = { components: { 'home.hero': { visible: false } }, texts: { en: { 'common:a': 'x' } } };
  mockFetch(200, { version: 2, config: cfg });
  expect(await publishedConfigSource()).toEqual(cfg);
  mockFetch(200, { version: 2, config: { components: 1, texts: {} } });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(publishedConfigSource()).rejects.toMatchObject({ code: 'contract' });
});

test('portalApi: lectura sin CSRF; escritura con X-CSRF-Token y cookies de la misma origen', async () => {
  setCsrf('tok-1');
  const fetch = mockFetch(200, doc);
  await portalApi.config();
  const [, getInit] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(getInit.credentials).toBe('same-origin');
  expect(getInit.headers).not.toHaveProperty('X-CSRF-Token');

  await portalApi.saveDraft(3, EMPTY_CONFIG);
  const [url, init] = fetch.mock.calls[1] as unknown as [string, RequestInit];
  expect(url).toMatch(/\/api\/portal\/config\/draft$/);
  expect(init.method).toBe('PUT');
  expect(init.credentials).toBe('same-origin');
  expect((init.headers as Record<string, string>)['X-CSRF-Token']).toBe('tok-1');
  expect(JSON.parse(init.body as string)).toEqual({ version: 3, draft: EMPTY_CONFIG });

  await portalApi.discardDraft(3);
  expect((fetch.mock.calls[2] as unknown as [string])[0]).toMatch(/draft\?version=3$/);
  await portalApi.rollback(3, 1);
  await portalApi.publish(3);
  expect((fetch.mock.calls[4] as unknown as [string])[0]).toMatch(/config\/published$/);
});

test('409 y 400 → error con el detail del servidor; el 400 conserva la lista de errores', async () => {
  mockFetch(409, { detail: 'La configuración cambió', version: 7 });
  const conflict = await portalApi.publish(3).catch((e) => e);
  expect(conflict).toBeInstanceOf(ApiError);
  expect(conflict).toMatchObject({ status: 409, currentVersion: 7 });
  expect(conflict.message).toBe('La configuración cambió');

  mockFetch(400, { detail: 'Configuración inválida', errors: ['a: mal', 'b: peor'] });
  const bad = await portalApi.saveDraft(3, EMPTY_CONFIG).catch((e) => e);
  expect(bad).toMatchObject({ status: 400, errors: ['a: mal', 'b: peor'] });
  expect(bad.message).toBe('Configuración inválida: a: mal · b: peor');
});

test('respuesta que no cumple el contrato → ApiError; red caída → status 0', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mockFetch(200, { version: 'x' });
  await expect(portalApi.config()).rejects.toMatchObject({ code: 'contract' });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Promise.reject(new TypeError('fail'))),
  );
  await expect(portalApi.sources()).rejects.toMatchObject({ status: 0 });
});

test('audit: arma la consulta omitiendo vacíos y valida la página', async () => {
  const fetch = mockFetch(200, { items: [], total: 0, page: 2, pages: 1 });
  await portalApi.audit({ page: 2, size: 10, action: 'publish', q: '' });
  expect((fetch.mock.calls[0] as unknown as [string])[0]).toMatch(/audit\?page=2&size=10&action=publish$/);
});
