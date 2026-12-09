import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderApp } from '@/test-utils';

const USER = {
  id: 1,
  first_name: 'Juan',
  last_name: 'Arenas',
  email: 'juan@unisimon.edu.co',
  status: 'active',
  account_type: 'institutional',
  email_verified: true,
  last_login_at: null,
  auth_methods: ['password'],
  identities: [],
  must_change_password: false,
  session: {
    id: 9,
    method: 'password',
    created_at: '2026-11-11T10:00:00Z',
    expires_at: '2026-11-11T22:00:00Z',
  },
};

const EMPTY = { components: {}, texts: {} };
const PORTAL_CONFIG = {
  version: 1,
  draft: EMPTY,
  published: EMPTY,
  publishedAt: null,
  publishedBy: null,
  history: [],
  user: { id: 1, name: 'Juan Arenas', permissions: ['portal.view'] },
};

/** BFF simulado: `logged` permite entrar ya con sesión (cookie compartida con noticias). */
function fakeBackend({
  permissions = ['portal.view'],
  logged: initial = false,
  draft = EMPTY,
}: { permissions?: string[]; logged?: boolean; draft?: unknown } = {}) {
  let logged = initial;
  const json = (status: number, body: unknown) =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
    );
  return vi.fn((url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.includes('/api/portal/config')) return json(200, { ...PORTAL_CONFIG, draft });
    if (u.includes('/api/portal/sources')) return json(200, { sources: {} });
    const path = u.replace(/^.*\/news-api/, '');
    if (path === '/auth/providers') return json(200, { password: true, microsoft: false });
    if (path === '/auth/me') return logged ? json(200, USER) : json(401, { detail: 'Sesión inválida' });
    if (path === '/auth/me/permissions')
      return json(200, {
        permissions,
        grants: [],
        names: Object.fromEntries(permissions.map((p) => [p, p])),
      });
    if (path === '/auth/login') {
      logged = true;
      return json(200, { user: USER, csrf_token: 'csrf-123' });
    }
    if (path === '/auth/logout' && init?.method === 'POST') {
      logged = false;
      return json(200, {});
    }
    return json(404, { detail: 'No encontrado' });
  });
}

async function login() {
  await userEvent.type(
    await screen.findByLabelText('Correo institucional', {}, { timeout: 10_000 }),
    'juan@unisimon.edu.co',
  );
  await userEvent.type(screen.getByLabelText('Contraseña'), 'Clave-Correcta-2026');
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

const NAV = 'Secciones del panel';
const TOOLS = [
  ['Fotos de investigadores', '/admin/fotos'],
  ['Centros', '/admin/centros'],
  ['Fotos de proyectos', '/admin/proyectos/fotos'],
  ['Ranking', '/admin/ranking'],
  ['Producción', '/admin/produccion'],
  ['Panel de noticias', '/admin/noticias'],
];

afterEach(() => vi.unstubAllGlobals());

test('el panel de noticias ya no muestra el grupo Portal', async () => {
  vi.stubGlobal('fetch', fakeBackend({ logged: true }));
  renderApp('/admin/noticias');
  const nav = await screen.findByRole('navigation', { name: NAV }, { timeout: 10_000 });
  expect(within(nav).getByText('Cuenta')).toBeInTheDocument();
  expect(within(nav).queryByText('Portal')).not.toBeInTheDocument();
  expect(within(nav).queryByRole('link', { name: 'Resumen' })).not.toBeInTheDocument();
});

test('/admin/portal sin sesión muestra el login con el título «Administración del proyecto»', async () => {
  vi.stubGlobal('fetch', fakeBackend());
  renderApp('/admin/portal');
  expect(await screen.findByLabelText('Correo institucional', {}, { timeout: 10_000 })).toBeInTheDocument();
  // El login trae su propio h1; el título del panel está en la marca de la barra superior.
  expect(screen.getByRole('heading', { level: 1, name: 'Inicia sesión' })).toBeInTheDocument();
  expect(screen.getByText('Administración del proyecto')).toBeInTheDocument();
  expect(screen.getByText('CRIS Unisimón')).toBeInTheDocument();
});

test('/admin/portal con sesión: grupos Portal, Herramientas (6 enlaces) y Cuenta', async () => {
  vi.stubGlobal('fetch', fakeBackend({ logged: true }));
  renderApp('/admin/portal');
  const nav = await screen.findByRole('navigation', { name: NAV }, { timeout: 10_000 });
  for (const g of ['Portal', 'Herramientas', 'Cuenta']) expect(within(nav).getByText(g)).toBeInTheDocument();
  expect(within(nav).getByRole('link', { name: 'Resumen' })).toHaveAttribute('href', '/admin/portal');
  expect(within(nav).getByRole('link', { name: 'Fuentes' })).toHaveAttribute('href', '/admin/portal/fuentes');
  for (const [label, href] of TOOLS)
    expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href);
  expect(within(nav).getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute(
    'href',
    '/admin/portal/mi-cuenta',
  );
  expect(await screen.findByRole('heading', { level: 1, name: 'Resumen del portal' })).toBeInTheDocument();
});

test('Publicación avisa en el menú cuántos cambios faltan por publicar', async () => {
  const draft = {
    components: { 'project.gallery': { visible: false }, 'news.latest': { limit: 3 } },
    texts: {},
  };
  vi.stubGlobal('fetch', fakeBackend({ logged: true, draft }));
  renderApp('/admin/portal');
  const nav = await screen.findByRole('navigation', { name: NAV }, { timeout: 10_000 });
  expect(
    await within(nav).findByRole(
      'link',
      { name: /^Publicación\s*2 cambios sin publicar$/ },
      { timeout: 5_000 },
    ),
  ).toHaveAttribute('href', '/admin/portal/publicacion');
});

test('sin cambios pendientes, Publicación no lleva aviso', async () => {
  vi.stubGlobal('fetch', fakeBackend({ logged: true }));
  renderApp('/admin/portal');
  await screen.findByRole('heading', { level: 1, name: 'Resumen del portal' }, { timeout: 10_000 });
  const nav = screen.getByRole('navigation', { name: NAV });
  expect(within(nav).getByRole('link', { name: 'Publicación' })).toBeInTheDocument();
  expect(within(nav).queryByText(/sin publicar/)).not.toBeInTheDocument();
});

test('sin permisos portal.*: Herramientas visibles y aviso de permiso en lugar de la vista', async () => {
  vi.stubGlobal('fetch', fakeBackend({ permissions: ['news.view'], logged: true }));
  renderApp('/admin/portal');
  expect(await screen.findByRole('alert', {}, { timeout: 10_000 })).toHaveTextContent('portal.view');
  const nav = screen.getByRole('navigation', { name: NAV });
  expect(within(nav).queryByText('Portal')).not.toBeInTheDocument();
  expect(within(nav).getByText('Herramientas')).toBeInTheDocument();
  for (const [label] of TOOLS) expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
});

test('iniciar sesión en /admin/portal y cerrar sesión vuelve al login', async () => {
  vi.stubGlobal('fetch', fakeBackend());
  renderApp('/admin/portal');
  await login();
  await screen.findByRole('navigation', { name: NAV }, { timeout: 10_000 });
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await waitFor(() => expect(screen.getByLabelText('Correo institucional')).toBeInTheDocument());
  // El login trae su propio h1; el título del panel está en la marca de la barra superior.
  expect(screen.getByRole('heading', { level: 1, name: 'Inicia sesión' })).toBeInTheDocument();
  expect(screen.getByText('Administración del proyecto')).toBeInTheDocument();
  expect(screen.getByText('CRIS Unisimón')).toBeInTheDocument();
});
