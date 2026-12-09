import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { AppProviders, AppRoutes, createQueryClient } from '@/app/App';
import { authorQueries } from '@/application/authors/author-queries';
import { centerQueries } from '@/application/centers/center-queries';
import { groupQueries } from '@/application/groups/group-queries';
import { projectQueries } from '@/application/projects/project-queries';
import { publicationQueries } from '@/application/publications/publication-queries';
import { relationQueries } from '@/application/relations/relation-queries';
import type { Product } from '@/domain/authors/author';
import type { PublicationRepository } from '@/domain/publications/publication';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import { AuthorTable } from '@/presentation/components/authors/AuthorTable';
import {
  EMPTY_FILTERS,
  ProductsTable,
  type ProductFilters,
} from '@/presentation/components/authors/ProductsTable';
import { UiConfigSourceContext } from '@/presentation/hooks/use-ui-config';
import {
  fakeCenterRepo,
  fakeGroupRepo,
  fakeProjectRepo,
  fakePublicationRepo,
  fakeRelationsRepo,
  fakeRepo,
  makeAuthor,
  makePublication,
} from '@/test-utils';
import { PublicationsTable } from './PublicationsTable';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });
const headers = (table: HTMLElement) =>
  within(table)
    .getAllByRole('columnheader')
    .map((h) => h.textContent);

/** Como renderApp, pero con una fuente de configuración publicada. */
function renderConfigured(url: string, cfg: UiConfig, publicationRepo: PublicationRepository) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  return render(
    <AppProviders
      queryClient={queryClient}
      queries={authorQueries(fakeRepo())}
      groups={groupQueries(fakeGroupRepo())}
      centers={centerQueries(fakeCenterRepo())}
      publications={publicationQueries(publicationRepo)}
      projects={projectQueries(fakeProjectRepo())}
      relations={relationQueries(fakeRelationsRepo())}
    >
      <UiConfigSourceContext.Provider value={async () => cfg}>
        <MemoryRouter initialEntries={[url]}>
          <AppRoutes />
        </MemoryRouter>
      </UiConfigSourceContext.Provider>
    </AppProviders>,
  );
}

const ranked = { ...makePublication(), position: 1 };

test('PublicationsTable respeta el orden y la selección de columns', () => {
  render(<PublicationsTable items={[ranked]} columns={['title', 'year']} />);
  expect(headers(screen.getByRole('table'))).toEqual(['Título', 'Año']);
  render(<PublicationsTable items={[ranked]} columns={['year', 'link', 'title']} />);
  expect(headers(screen.getAllByRole('table')[1]!)).toEqual(['Año', 'Enlace', 'Título']);
});

test('/productos: columnas y tamaño de página desde products.table', async () => {
  const repo = fakePublicationRepo();
  const list = vi.spyOn(repo, 'list');
  renderConfigured(
    '/productos',
    config({ 'products.table': { items: ['citations', 'title'], limit: 5 } }),
    repo,
  );
  const table = await screen.findByRole('table', { name: 'Ranking de publicaciones' });
  await waitFor(() => expect(headers(table)).toEqual(['Citas', 'Título']));
  await waitFor(() =>
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ pageSize: 5 }), expect.anything()),
  );
});

test('/productos: tarjetas de products.hero en el orden configurado', async () => {
  renderConfigured(
    '/productos',
    config({ 'products.hero': { items: ['cites', 'total'] } }),
    fakePublicationRepo(),
  );
  await waitFor(() => expect(document.querySelectorAll('dl dt')).toHaveLength(2));
  const labels = [...document.querySelectorAll('dl dt')].map((d) => d.textContent);
  expect(labels).toEqual(['Citas recibidas', 'Publicaciones indexadas en Scopus']);
});

test('/productos: products.chart oculto quita el botón del gráfico y products.criteria el de criterios', async () => {
  renderConfigured(
    '/productos',
    config({ 'products.chart': { visible: false }, 'products.criteria': { visible: false } }),
    fakePublicationRepo(),
  );
  await screen.findByRole('table', { name: 'Ranking de publicaciones' });
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Ver evolución anual' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Criterios de ranking' })).not.toBeInTheDocument();
  });
});

test('/productos: products.chart items define las series visibles al abrir', async () => {
  const user = userEvent.setup();
  renderConfigured('/productos', config({ 'products.chart': { items: ['nc'] } }), fakePublicationRepo());
  await user.click(await screen.findByRole('button', { name: 'Ver evolución anual' }));
  const panel = document.getElementById('pubs-chart')!;
  await within(panel).findByText(/Publicaciones indexadas en Scopus/);
  expect(within(panel).getAllByRole('button', { pressed: true })).toHaveLength(1);
  expect(within(panel).getAllByRole('button', { pressed: false })).toHaveLength(3);
});

function withConfig(ui: ReactNode, cfg: UiConfig) {
  return render(
    <UiConfigSourceContext.Provider value={async () => cfg}>
      <MemoryRouter>{ui}</MemoryRouter>
    </UiConfigSourceContext.Provider>,
    { wrapper: ({ children }) => <Providers>{children}</Providers> },
  );
}
function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

test('AuthorTable: columnas de authors.table en el orden configurado', async () => {
  withConfig(
    <AuthorTable authors={[makeAuthor()]} />,
    config({ 'authors.table': { items: ['researcher', 'rank'] } }),
  );
  await waitFor(() => expect(screen.getAllByRole('columnheader')).toHaveLength(2));
  const heads = screen.getAllByRole('columnheader').map((h) => h.textContent ?? '');
  expect(heads[0]).toMatch(/^Investigador/);
  expect(heads[1]).toMatch(/^Puesto/);
  const row = screen.getAllByRole('row')[1]!;
  expect(within(row).getAllByRole('cell')).toHaveLength(1);
  expect(within(row).getByText('#4')).toBeInTheDocument();
});

const product = (i: number): Product => ({
  key: `p${i}`,
  typology: 'GNC',
  type: 'Artículo científico',
  title: `Producto ${i}`,
  authors: null,
  year: 2020,
  venue: null,
  index: null,
  citations: null,
  doi: null,
  url: null,
});

function Harness() {
  const [filters, setFilters] = useState<ProductFilters>(EMPTY_FILTERS);
  return (
    <ProductsTable
      products={Array.from({ length: 25 }, (_, i) => product(i))}
      filters={filters}
      onFiltersChange={setFilters}
    />
  );
}

test('ProductsTable: columnas de production.table y limit como tamaño de «cargar más»', async () => {
  const user = userEvent.setup();
  withConfig(<Harness />, config({ 'production.table': { items: ['title', 'year'], limit: 10 } }));
  await waitFor(() =>
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Título', 'Año']),
  );
  expect(screen.getAllByRole('row')).toHaveLength(11); // cabecera + 10
  await user.click(screen.getByRole('button', { name: /Mostrar 10 más/ }));
  expect(screen.getAllByRole('row')).toHaveLength(21);
});

test('ProductsTable sin config: todas las columnas y páginas de 25', () => {
  withConfig(<Harness />, config({}));
  expect(screen.getAllByRole('columnheader')).toHaveLength(6);
  expect(screen.getAllByRole('row')).toHaveLength(26);
});
