import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { COMPONENTS, FINDINGS, catalogStats, consumersOf } from '@/domain/ui-config/catalog';
import { ENDPOINT_SCHEMAS } from '@/infrastructure/ui-config/endpoint-schemas';
import { schemaTree } from '@/infrastructure/ui-config/schema-tree';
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
const COMPONENT = COMPONENTS.find((c) => c.uses.length > 0)!;

const PORTAL_CONFIG = {
  version: 4,
  draft: { components: { [COMPONENT.id]: { visible: false } }, texts: {} },
  published: EMPTY,
  publishedAt: '2026-11-10T15:00:00Z',
  publishedBy: 'Ana Admin',
  history: [{ version: 3, publishedAt: '2026-11-10T15:00:00Z', publishedBy: 'Ana Admin' }],
  user: { id: 1, name: 'Juan Arenas', permissions: ['portal.view'] },
};

const SOURCES = {
  sources: {
    'metrik:groups': {
      lastOkAt: '2026-11-11T10:00:00Z',
      lastErrorAt: null,
      lastError: null,
      lastMs: 120,
      okCount: 5,
      errorCount: 0,
    },
    'collab:countries': {
      lastOkAt: '2026-11-11T09:00:00Z',
      lastErrorAt: '2026-11-11T11:00:00Z',
      lastError: 'Tiempo de espera agotado',
      lastMs: null,
      okCount: 2,
      errorCount: 3,
    },
  },
};

const AUDIT = {
  items: [
    {
      at: '2026-11-11T12:00:00Z',
      actor: { id: 7, name: 'Laura Editora' },
      action: 'draft.update',
      target: `component:${COMPONENT.id}`,
      before: null,
      after: { visible: false },
    },
    {
      at: '2026-11-11T12:05:00Z',
      actor: { id: 7, name: 'Laura Editora' },
      action: 'draft.update',
      target: 'text:es:home:hero.title',
      before: 'a',
      after: 'b',
    },
  ],
  total: 2,
  page: 1,
  pages: 1,
};

function fakeBackend({ permissions = ['portal.view'] }: { permissions?: string[] } = {}) {
  let logged = false;
  const json = (status: number, body: unknown) =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
    );
  return vi.fn((url: string) => {
    const u = String(url);
    if (u.includes('/api/portal/config')) return json(200, PORTAL_CONFIG);
    if (u.includes('/api/portal/sources')) return json(200, SOURCES);
    if (u.includes('/api/portal/audit')) return json(200, AUDIT);
    if (u.endsWith('/api/publications'))
      return json(200, { items: [1, 2, 3, 4, 5].map((n) => ({ title: `Pub ${n}` })), total: 5 });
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

afterEach(() => vi.unstubAllGlobals());

test('portal: con portal.view se ve el grupo y el Resumen con cifras, fuente con errores y hallazgos', async () => {
  vi.stubGlobal('fetch', fakeBackend());
  renderApp('/admin/portal');
  await login();

  expect(await screen.findByRole('heading', { level: 1, name: 'Resumen del portal' })).toBeInTheDocument();
  const nav = screen.getByRole('navigation', { name: 'Secciones del panel' });
  expect(within(nav).getByText('Portal')).toBeInTheDocument();
  for (const item of ['Resumen', 'Fuentes', 'Estructuras JSON', 'Auditoría del portal'])
    expect(within(nav).getByRole('link', { name: item })).toBeInTheDocument();

  const stats = catalogStats();
  const cifras = within(screen.getByLabelText('Cifras del catálogo'));
  const expected: [string, number][] = [
    ['Fuentes', stats.sources],
    ['Endpoints', stats.endpoints],
    ['Vistas', stats.views],
    ['Componentes', stats.components],
    ['Propiedades JSON rastreadas', stats.properties],
    ['Configurables', stats.configurable],
    ['Estáticos', stats.staticComponents],
  ];
  for (const [label, n] of expected)
    expect(cifras.getByText(label).nextElementSibling).toHaveTextContent(String(n));

  // Publicación: versión, autor y cambios pendientes (1 componente distinto entre publicada y borrador).
  expect(await screen.findByText(/Publicada por Ana Admin/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ir a Publicación' })).toHaveAttribute(
    'href',
    '/admin/portal/publicacion',
  );
  expect(screen.getByText('Cambios pendientes en el borrador:').querySelector('strong')).toHaveTextContent(
    '1',
  );

  // Fuentes: una disponible, una con errores, el resto sin datos.
  const collab = (await screen.findByText('API de colaboración (ETL)')).closest('li')!;
  expect(within(collab).getByText('Con errores')).toBeInTheDocument();
  const metrik = screen.getByText('Metri-K').closest('li')!;
  expect(within(metrik).getByText('Disponible')).toBeInTheDocument();
  expect(screen.getAllByText('Sin datos aún').length).toBe(3);
  expect(screen.getByText('Tiempo de espera agotado')).toBeInTheDocument();

  // Hallazgos agrupados por tipo con etiqueta legible.
  expect(screen.getByRole('region', { name: 'Inconsistencias' })).toBeInTheDocument();
  expect(screen.getByText(FINDINGS[0]!.text)).toBeInTheDocument();
});

test('portal: sin permisos portal.* no hay grupo y la ruta muestra sin acceso', async () => {
  vi.stubGlobal('fetch', fakeBackend({ permissions: ['news.view'] }));
  renderApp('/admin/portal');
  await login();
  expect(await screen.findByRole('alert')).toHaveTextContent('portal.view');
  const nav = screen.getByRole('navigation', { name: 'Secciones del panel' });
  expect(within(nav).queryByText('Portal')).not.toBeInTheDocument();
  expect(within(nav).queryByRole('link', { name: 'Fuentes' })).not.toBeInTheDocument();
});

test('portal/fuentes: salud por recurso, variable de entorno (solo nombre) y búsqueda', async () => {
  vi.stubGlobal('fetch', fakeBackend());
  renderApp('/admin/portal/fuentes');
  await login();
  expect(await screen.findByText(/Los endpoints no se editan desde el portal/)).toBeInTheDocument();
  expect(await screen.findByText('CRIS_METRIK_URL')).toBeInTheDocument();
  expect(await screen.findByText('Tiempo de espera agotado (', { exact: false })).toBeInTheDocument();
  expect(screen.getByText('120 ms')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Buscar fuente o endpoint'), 'orcid');
  expect(screen.queryByText('CRIS_METRIK_URL')).not.toBeInTheDocument();
  expect(screen.getByText('CRIS_ORCID_URL')).toBeInTheDocument();
});

test('portal/estructuras: propiedades con consumidores, «Sin uso» y respuesta real recortada', async () => {
  const fetchMock = fakeBackend();
  vi.stubGlobal('fetch', fetchMock);
  renderApp('/admin/portal/estructuras');
  await login();

  const tree = schemaTree(ENDPOINT_SCHEMAS['/api/publications']!).map((n) => ({
    ...n,
    consumers: consumersOf('/api/publications', n.path),
  }));
  const used = tree.find((n) => n.consumers.length > 0)!;
  const unused = tree.find((n) => n.consumers.length === 0)!;

  await userEvent.click(
    await screen.findByRole('button', { name: '/api/publications' }, { timeout: 10_000 }),
  );
  const usedRow = document.querySelector(`tr[data-path="${used.path}"]`) as HTMLElement;
  expect(within(usedRow).getByText(used.consumers[0]!.name)).toBeInTheDocument();
  expect(within(usedRow).queryByText('Sin uso')).not.toBeInTheDocument();
  const unusedRow = document.querySelector(`tr[data-path="${unused.path}"]`) as HTMLElement;
  expect(within(unusedRow).getByText('Sin uso')).toBeInTheDocument();

  await userEvent.click(screen.getByLabelText('Mostrar solo propiedades sin uso'));
  expect(document.querySelector(`tr[data-path="${used.path}"]`)).toBeNull();
  expect(document.querySelector(`tr[data-path="${unused.path}"]`)).not.toBeNull();

  await userEvent.click(screen.getByRole('button', { name: 'Ver respuesta real' }));
  const pre = await screen.findByText(/"Pub 1"/);
  expect(pre.textContent).toContain('"Pub 3"');
  expect(pre.textContent).not.toContain('"Pub 4"');
  expect(screen.getByRole('status')).toHaveTextContent('items (2 más)');
  expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/api/publications'))).toBe(true);
});

test('portal/estructuras: una ruta con parámetros pide el valor antes de consultar', async () => {
  const fetchMock = fakeBackend();
  vi.stubGlobal('fetch', fetchMock);
  renderApp('/admin/portal/estructuras');
  await login();
  await userEvent.click(await screen.findByRole('button', { name: '/api/groups/{id}' }, { timeout: 10_000 }));
  expect(screen.getByRole('button', { name: 'Ver respuesta real' })).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Valor de id'), 'g 1');
  await userEvent.click(screen.getByRole('button', { name: 'Ver respuesta real' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/api/groups/g%201'))).toBe(true),
  );
  // La muestra no existe en el backend simulado: el error se muestra.
  expect(await screen.findByText(/respondió con el error 404/)).toBeInTheDocument();
});

test('portal/auditoria: lista el cambio con el actor y el objetivo legible; filtra por acción', async () => {
  const fetchMock = fakeBackend();
  vi.stubGlobal('fetch', fetchMock);
  renderApp('/admin/portal/auditoria');
  await login();
  expect(await screen.findAllByText('Laura Editora')).toHaveLength(2);
  expect(screen.getByText(COMPONENT.name)).toBeInTheDocument();
  expect(screen.getByText('Texto (es) home:hero.title')).toBeInTheDocument();

  await userEvent.selectOptions(screen.getByLabelText('Acción'), 'publish');
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(
        ([u]) => String(u).includes('/api/portal/audit') && String(u).includes('action=publish'),
      ),
    ).toBe(true),
  );
});
