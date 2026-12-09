import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import { renderApp, renderAppWithConfig } from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const item = (id: number, over: object = {}) => ({
  id,
  title: `Noticia ${id}`,
  slug: `noticia-${id}`,
  summary: `Resumen ${id}`,
  content: '<p>Cuerpo de la noticia</p>',
  image_url: `/media/news/${id}-0123456789abcdef.webp`,
  image_caption: `Foto ${id}`,
  category_id: 1,
  category_ids: [1, 2],
  author_id: 1,
  relevance_level: 'high',
  priority: 0,
  is_featured: true,
  is_pinned: false,
  start_at: null,
  end_at: null,
  published_at: '2026-11-10T12:00:00Z',
  created_at: '2026-11-10T12:00:00Z',
  updated_at: '2026-11-10T12:00:00Z',
  status: 'published',
  tags: ['ciencia'],
  scopes: [],
  people: [{ person_type: 'researcher', orcid: '0000-0002-1825-0097', relationship_type: 'protagonist' }],
  media: [{ kind: 'link', url: 'https://example.org/x', title: 'Enlace X' }],
  ...over,
});

const CATALOGS = {
  statuses: [],
  relevance_levels: [],
  scope_types: [],
  person_types: [],
  relationship_types: [{ id: 1, code: 'protagonist', name: 'Protagonista' }],
  categories: [
    { id: 1, name: 'Investigación' },
    { id: 2, name: 'Eventos' },
  ],
};
const PROFILE = {
  orcid: '0000-0002-1825-0097',
  uri: 'https://orcid.org/0000-0002-1825-0097',
  givenName: 'Josiah',
  middleName: null,
  familyName: 'Carberry',
  publishedName: null,
  displayName: 'Josiah Carberry',
  biography: null,
  country: null,
  createdAt: null,
  lastModifiedAt: null,
  educations: [],
  employments: [
    {
      kind: 'employment',
      organization: 'Wesleyan University',
      department: null,
      role: 'Professor',
      startDate: null,
      endDate: null,
      current: true,
      city: null,
      region: null,
      country: null,
      orgId: null,
      ror: null,
      url: null,
      source: null,
      visibility: 'public',
      putCode: 1,
    },
  ],
};

function stubNews(list: unknown[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const path = String(url).replace(/^.*\/news-api/, '');
      const body = path.startsWith('/news?')
        ? list
        : path === '/news/noticia-1'
          ? list[0]
          : path === '/news/catalogs'
            ? CATALOGS
            : path === '/api/orcid/0000-0002-1825-0097'
              ? PROFILE
              : null;
      return Promise.resolve(
        new Response(JSON.stringify(body ?? { detail: 'No encontrado' }), {
          status: body ? 200 : 404,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    }),
  );
}

const many = (n: number) => Array.from({ length: n }, (_, i) => item(i + 1));
const latestItems = () =>
  within(document.getElementById('latest-news')!.closest('section')!).queryAllByRole('listitem');

afterEach(() => vi.unstubAllGlobals());

async function openArticle(components?: UiConfig['components']) {
  stubNews(many(10));
  if (components) renderAppWithConfig('/noticias/noticia-1', config(components));
  else renderApp('/noticias/noticia-1');
  await screen.findByRole('heading', { level: 1, name: 'Noticia 1' });
}

test('sin config: la noticia muestra todos los datos, la columna "Lo último" con 6 y la llamada de contacto', async () => {
  await openArticle();
  expect(screen.getByText('Resumen 1')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Foto 1' })).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Categorías' })).toBeInTheDocument();
  expect(screen.getByText('Universidad Simón Bolívar')).toBeInTheDocument();
  expect(screen.getByText(/Publicada el/)).toBeInTheDocument();
  expect(within(screen.getByRole('article')).getByText(/min de lectura/)).toBeInTheDocument();
  expect(document.getElementById('news-links')).not.toBeNull();
  expect(screen.getByText('#ciencia')).toBeInTheDocument();
  expect(await screen.findByText('Protagonista')).toBeInTheDocument();
  expect(screen.getByText('Professor · Wesleyan University')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ver perfil en ORCID/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Compartir noticia/ })).toBeInTheDocument();
  await waitFor(() => expect(latestItems()).toHaveLength(6));
});

test('news.latest: el límite recorta la lista', async () => {
  await openArticle({ 'news.latest': { limit: 2 } });
  await waitFor(() => expect(latestItems()).toHaveLength(2));
});

test('news.latest: visible=false quita la columna', async () => {
  await openArticle({ 'news.latest': { visible: false } });
  await waitFor(() => expect(document.getElementById('latest-news')).toBeNull());
  expect(screen.getByText('Resumen 1')).toBeInTheDocument();
});

test('news.header: apagar datos quita cada uno y deja el título', async () => {
  await openArticle({ 'news.header': { items: ['date'] } });
  await waitFor(() => expect(screen.queryByText('Resumen 1')).toBeNull());
  expect(screen.queryByRole('img', { name: 'Foto 1' })).toBeNull();
  expect(screen.queryByRole('list', { name: 'Categorías' })).toBeNull();
  expect(screen.queryByText('Universidad Simón Bolívar')).toBeNull();
  expect(within(screen.getByRole('article')).queryByText(/min de lectura/)).toBeNull();
  expect(screen.getByText(/Publicada el/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'Noticia 1' })).toBeInTheDocument();
});

test('news.header: con todo apagado no queda meta y el título sigue', async () => {
  await openArticle({ 'news.header': { items: [] } });
  await waitFor(() => expect(screen.queryByText(/Publicada el/)).toBeNull());
  expect(within(screen.getByRole('article')).queryByText(/min de lectura/)).toBeNull();
  expect(screen.getByRole('heading', { level: 1, name: 'Noticia 1' })).toBeInTheDocument();
});

test('news.body: apagar media y tags los quita y el contenido sigue', async () => {
  await openArticle({ 'news.body': { items: [] } });
  await waitFor(() => expect(screen.queryByText('#ciencia')).toBeNull());
  expect(document.getElementById('news-links')).toBeNull();
  expect(screen.getByText('Cuerpo de la noticia')).toBeInTheDocument();
});

test('news.people: apagar datos deja el nombre; ocultar quita la sección', async () => {
  await openArticle({ 'news.people': { items: ['role'] } });
  expect(await screen.findByText('Josiah Carberry')).toBeInTheDocument();
  expect(screen.getByText('Protagonista')).toBeInTheDocument();
  expect(screen.queryByText('Professor · Wesleyan University')).toBeNull();
  expect(screen.queryByRole('link', { name: /Ver perfil en ORCID/ })).toBeNull();
});

test('news.people: visible=false quita la sección completa', async () => {
  await openArticle({ 'news.people': { visible: false } });
  await waitFor(() => expect(document.getElementById('news-people')).toBeNull());
  expect(screen.getByText('Cuerpo de la noticia')).toBeInTheDocument();
});

test('news.share: apagar opciones las quita del menú', async () => {
  // news.header sirve de señal de que la config ya llegó (el resumen desaparece).
  await openArticle({ 'news.share': { items: ['email'] }, 'news.header': { items: [] } });
  await waitFor(() => expect(screen.queryByText('Resumen 1')).toBeNull());
  await userEvent.click(screen.getByRole('button', { name: /Compartir noticia/ }));
  expect(screen.queryByText('WhatsApp')).toBeNull();
  expect(screen.getByText('Correo electrónico')).toBeInTheDocument();
  expect(screen.queryByText('Facebook')).toBeNull();
  expect(screen.queryByText('Copiar vínculo')).toBeNull();
});

test('news.share: todo apagado no pinta el botón flotante', async () => {
  await openArticle({ 'news.share': { items: [] } });
  await waitFor(() => expect(screen.queryByRole('button', { name: /Compartir noticia/ })).toBeNull());
  expect(screen.getByText('Cuerpo de la noticia')).toBeInTheDocument();
});

test('layout.contact: sin config se ve la llamada de contacto', async () => {
  stubNews([]);
  renderApp('/centros');
  await waitFor(() => expect(document.getElementById('cta-title')).not.toBeNull());
});

test('layout.contact: visible=false la quita de una página que la usa', async () => {
  stubNews([]);
  renderAppWithConfig('/centros', config({ 'layout.contact': { visible: false } }));
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => expect(document.getElementById('cta-title')).toBeNull());
});
