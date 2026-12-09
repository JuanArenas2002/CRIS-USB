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
const ALL = ['portal.view', 'portal.edit', 'portal.publish', 'portal.admin'];

interface Call {
  method: string;
  url: string;
  body: unknown;
}

function fakeBackend({
  permissions = ALL,
  putStatus = 200,
  draft = EMPTY,
}: { permissions?: string[]; putStatus?: number; draft?: unknown } = {}) {
  let logged = false;
  const calls: Call[] = [];
  const config = () => ({
    version: 4,
    draft,
    published: EMPTY,
    publishedAt: '2026-11-10T15:00:00Z',
    publishedBy: 'Ana Admin',
    history: [{ version: 3, publishedAt: '2026-11-10T15:00:00Z', publishedBy: 'Ana Admin' }],
    user: { id: 1, name: 'Juan Arenas', permissions },
  });
  const json = (status: number, body: unknown) =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
    );
  const fn = vi.fn((url: string, init?: RequestInit) => {
    const u = String(url);
    const method = init?.method ?? 'GET';
    if (u.includes('/api/portal/config')) {
      calls.push({ method, url: u, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (method === 'GET') return json(200, config());
      if (putStatus !== 200)
        return json(putStatus, { detail: 'Conflicto', version: 5, errors: ['x: no válido'] });
      return json(200, config());
    }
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
    return json(404, { detail: 'No encontrado' });
  });
  return { fn, calls, writes: () => calls.filter((c) => c.method !== 'GET') };
}

async function login() {
  // La primera carga del panel (lazy) puede tardar más que el margen por defecto.
  await userEvent.type(
    await screen.findByLabelText('Correo institucional', {}, { timeout: 10_000 }),
    'juan@unisimon.edu.co',
  );
  await userEvent.type(screen.getByLabelText('Contraseña'), 'Clave-Correcta-2026');
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

const T = { timeout: 10_000 };
const DETAIL = '/admin/portal/componentes/products.table';

afterEach(() => vi.unstubAllGlobals());

test('detalle: quitar una columna y subir otra guarda items en el orden esperado con la versión actual', async () => {
  const b = fakeBackend();
  vi.stubGlobal('fetch', b.fn);
  renderApp(DETAIL);
  await login();

  await userEvent.click(await screen.findByLabelText('Idioma', {}, T));
  await userEvent.click(screen.getByRole('button', { name: 'Subir Año' }));
  // «Título» es obligatorio: no se puede desmarcar.
  expect(screen.getByRole('checkbox', { name: /^Título/ })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar en borrador' }));

  expect(await screen.findByText('Cambios guardados en el borrador.')).toBeInTheDocument();
  const put = b.writes()[0]!;
  expect(put.method).toBe('PUT');
  expect(put.url).toContain('/api/portal/config/draft');
  expect(put.body).toEqual({
    version: 4,
    draft: {
      components: {
        'products.table': {
          items: [
            'rank',
            'score',
            'year',
            'title',
            'type',
            'journal',
            'citations',
            'openAccess',
            'international',
            'correspondence',
            'link',
          ],
        },
      },
      texts: {},
    },
  });
});

test('detalle: con items fixed no hay Subir/Bajar y se pueden desmarcar todos', async () => {
  const b = fakeBackend();
  vi.stubGlobal('fetch', b.fn);
  renderApp('/admin/portal/componentes/authors.hero');
  await login();

  await screen.findByRole('checkbox', { name: /^Total/ }, T);
  expect(screen.queryByRole('button', { name: /^Subir/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Bajar/ })).not.toBeInTheDocument();
  for (const name of ['Total', 'Sénior y emérito', 'Asociados', 'Junior']) {
    await userEvent.click(screen.getByRole('checkbox', { name: new RegExp(`^${name}`) }));
  }
  await userEvent.click(screen.getByRole('button', { name: 'Guardar en borrador' }));

  expect(await screen.findByText('Cambios guardados en el borrador.')).toBeInTheDocument();
  expect(b.writes()[0]!.body).toEqual({
    version: 4,
    draft: { components: { 'authors.hero': { items: [] } }, texts: {} },
  });
}, 20_000);

test('detalle: un 409 avisa que otra persona guardó y recarga la configuración', async () => {
  const b = fakeBackend({ putStatus: 409 });
  vi.stubGlobal('fetch', b.fn);
  renderApp(DETAIL);
  await login();

  await userEvent.click(await screen.findByLabelText('Idioma', {}, T));
  const gets = () => b.calls.filter((c) => c.method === 'GET').length;
  const before = gets();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar en borrador' }));
  expect(await screen.findByText(/Otra persona guardó cambios/)).toBeInTheDocument();
  await waitFor(() => expect(gets()).toBeGreaterThan(before));
});

test('detalle: un 400 lista los errores de validación', async () => {
  const b = fakeBackend({ putStatus: 400 });
  vi.stubGlobal('fetch', b.fn);
  renderApp(DETAIL);
  await login();
  await userEvent.click(await screen.findByLabelText('Idioma', {}, T));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar en borrador' }));
  expect(await screen.findByText('x: no válido')).toBeInTheDocument();
});

test('detalle: con solo portal.view se ve la trazabilidad pero no el editor', async () => {
  vi.stubGlobal('fetch', fakeBackend({ permissions: ['portal.view'] }).fn);
  renderApp(DETAIL);
  await login();

  expect(await screen.findByRole('heading', { level: 1, name: 'PublicationsTable' }, T)).toBeInTheDocument();
  expect(screen.getByText('Dato de API')).toBeInTheDocument();
  expect(screen.getByText('Calculado en el frontend')).toBeInTheDocument();
  expect(screen.getByText(/se verá en/)).toBeInTheDocument();
  await screen.findByText('Original del código');
  expect(screen.queryByRole('heading', { name: 'Editar en el borrador' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Guardar en borrador' })).not.toBeInTheDocument();
});

test('componentes: filtra por configurables, muestra insignias y enlaza al detalle', async () => {
  vi.stubGlobal(
    'fetch',
    fakeBackend({ draft: { components: { 'products.table': { limit: 5 } }, texts: {} } }).fn,
  );
  renderApp('/admin/portal/componentes');
  await login();

  await screen.findByRole('heading', { level: 1, name: 'Componentes' }, T);
  await userEvent.type(
    screen.getByLabelText('Buscar por nombre, identificador o archivo'),
    'PublicationsTable',
  );
  const link = (await screen.findAllByRole('link', { name: 'PublicationsTable' }))[0]!;
  expect(link).toHaveAttribute('href', DETAIL);
  const row = link.closest('li')!;
  expect(within(row).getByText('Configurable')).toBeInTheDocument();
  expect(await within(row).findByText('Borrador sin publicar')).toBeInTheDocument();

  await userEvent.click(screen.getByLabelText('Con cambios sin publicar'));
  expect(screen.getAllByRole('link', { name: 'PublicationsTable' }).length).toBeGreaterThan(0);
});

test('contenido: el reemplazo en español de una clave real se guarda en texts.es', async () => {
  const b = fakeBackend();
  vi.stubGlobal('fetch', b.fn);
  renderApp('/admin/portal/contenido');
  await login();

  await userEvent.type(
    await screen.findByLabelText('Buscar por clave o texto', {}, T),
    'common:skipToContent',
  );
  const row = await screen.findByRole('article', { name: 'common:skipToContent' });
  await userEvent.type(
    within(row).getByLabelText('Reemplazo en español', { exact: false }),
    'Ir al contenido',
  );
  await userEvent.click(within(row).getByRole('button', { name: 'Guardar en borrador' }));

  await within(row).findByText('Cambios guardados en el borrador.');
  expect(b.writes()[0]!.body).toEqual({
    version: 4,
    draft: { components: {}, texts: { es: { 'common:skipToContent': 'Ir al contenido' } } },
  });
});

const PENDING = { components: { 'products.table': { limit: 5 } }, texts: {} };

test('publicación: con confirmación publica con la versión; sin portal.publish no hay botón', async () => {
  const b = fakeBackend({ draft: PENDING });
  vi.stubGlobal('fetch', b.fn);
  renderApp('/admin/portal/publicacion');
  await login();

  await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }, T));
  expect(await screen.findByText(/Se publicarán 1 cambio\./, { selector: 'p' }, T)).toBeInTheDocument();
  await userEvent.click(
    within(screen.getByRole('dialog', { hidden: true })).getByRole('button', {
      name: 'Publicar',
      hidden: true,
    }),
  );
  await waitFor(() => expect(b.writes()).toHaveLength(1));
  expect(b.writes()[0]).toMatchObject({ method: 'PUT', body: { version: 4 } });
  expect(b.writes()[0]!.url).toContain('/api/portal/config/published');
});

test('publicación: sin portal.publish ni portal.admin no hay acciones', async () => {
  vi.stubGlobal('fetch', fakeBackend({ permissions: ['portal.view'], draft: PENDING }).fn);
  renderApp('/admin/portal/publicacion');
  await login();
  expect(await screen.findByText(/Cambios pendientes \(1\)/, {}, T)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Descartar borrador' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Cargar en borrador/ })).not.toBeInTheDocument();
});

test('publicación: «Cargar en borrador» del historial llama a rollback', async () => {
  const b = fakeBackend();
  vi.stubGlobal('fetch', b.fn);
  renderApp('/admin/portal/publicacion');
  await login();

  await userEvent.click(await screen.findByRole('button', { name: 'Cargar en borrador la versión 3' }, T));
  await userEvent.click(screen.getByRole('button', { name: 'Cargar en borrador', hidden: true }));
  await waitFor(() => expect(b.writes()).toHaveLength(1));
  expect(b.writes()[0]).toMatchObject({ method: 'PUT', body: { version: 4, to: 3 } });
  expect(b.writes()[0]!.url).toContain('/api/portal/config/rollback');
});
