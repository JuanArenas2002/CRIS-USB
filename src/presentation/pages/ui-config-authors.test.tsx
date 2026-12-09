import { screen, waitFor } from '@testing-library/react';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import { fakeRepo, makeAuthor, renderApp, renderAppWithConfig } from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const ranking = { index: 92.5, rank: 1, centerRank: 1, center: 'MACONDOLAB' };
const withMetrics = makeAuthor({
  metrics: { hIndex: 12, scopusPublications: 5, products: 2 },
  tiers: { top12: ranking },
  production: {
    publications: [
      {
        id: 1,
        title: 'Artículo Uno',
        year: 2024,
        journal: 'Revista',
        type: 'Article',
        citedBy: 5,
        doi: null,
        url: null,
        authors: null,
      },
    ],
    theses: [],
    developments: [],
  },
});
const withoutMetrics = makeAuthor({ tiers: { top12: ranking } });

const dts = () => [...document.querySelectorAll('dt')].map((dt) => dt.textContent);
const CARDS = '/investigadores?vista=top12';
const PROFILE = '/investigadores/7-ana-maria-perez';

async function profile(components: UiConfig['components'] | null) {
  const repo = fakeRepo({}, [withMetrics]);
  if (components) renderAppWithConfig(PROFILE, config(components), repo);
  else renderApp(PROFILE, repo);
  await screen.findByRole('heading', { level: 1, name: 'Ana María Pérez' });
}

async function cards(components: UiConfig['components'] | null, author = withMetrics) {
  const repo = fakeRepo({}, [author]);
  if (components) renderAppWithConfig(CARDS, config(components), repo);
  else renderApp(CARDS, repo);
  await screen.findByRole('link', { name: 'Ana María Pérez' });
}

test('authors.hero: apaga datos, el resto sigue y todo apagado quita el bloque', async () => {
  renderAppWithConfig('/investigadores', config({ 'authors.hero': { items: ['total', 'junior'] } }));
  await waitFor(() => expect(dts()).toEqual(['Investigadores en el ranking', 'Investigadores Junior']));
});

test('authors.hero: sin ningún dato no queda el bloque', async () => {
  renderAppWithConfig('/investigadores', config({ 'authors.hero': { items: [] } }));
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => expect(screen.queryByText('Investigadores en el ranking')).toBeNull());
  expect(document.querySelector('section[aria-labelledby=hero-title] dl')).toBeNull();
});

test('authors.usbIndex: ocultar quita el botón "¿Cómo se calcula?"', async () => {
  renderAppWithConfig('/investigadores', config({ 'authors.usbIndex': { visible: false } }));
  await screen.findByText('1 Perfil Activo');
  expect(screen.queryByText('¿Cómo se calcula?')).toBeNull();
});

test('authors.card: apaga métricas, medidor y pie; el enlace de la tarjeta sigue', async () => {
  await cards({ 'authors.card': { items: ['hIndex', 'centers'] } });
  const card = document.querySelector('article')!;
  await waitFor(() => expect(card.querySelectorAll('dt')).toHaveLength(1));
  expect(card.textContent).not.toContain('Productos');
  expect(card.querySelector('dt')?.textContent).toContain('Índice H Scopus');
  expect(card.querySelectorAll('dt')).toHaveLength(1);
  expect(card.querySelector('[role=meter]')).toBeNull();
  expect(card.querySelector('ul[aria-label="Centros de investigación"]')).not.toBeNull();
  expect(card.querySelector('ul[aria-label="Identificadores disponibles"]')).toBeNull();
  expect(screen.getByRole('link', { name: 'Ana María Pérez' })).toHaveAttribute(
    'href',
    '/investigadores/7-ana-maria-perez',
  );
});

test('authors.card: sin métricas se apagan categoría y formación; sin pie no queda borde', async () => {
  await cards({ 'authors.card': { items: ['usbMeter', 'category'] } }, withoutMetrics);
  await waitFor(() => expect(screen.queryByText('Formación')).toBeNull());
  const card = document.querySelector('article')!;
  expect(card.querySelectorAll('dt')).toHaveLength(1);
  expect(card.querySelector('[role=meter]')).not.toBeNull();
  expect(card.querySelector('ul')).toBeNull();
  expect(card.querySelector('.border-t')).toBeNull();
});

test('author.hero: apaga datos del encabezado y el resto sigue', async () => {
  await profile({ 'author.hero': { items: ['mainGroup', 'groups'] } });
  await waitFor(() => expect(screen.queryByText('Formación académica')).toBeNull());
  expect(screen.getByText('Grupo principal')).toBeInTheDocument();
  expect(screen.queryByText('Categoría Minciencias')).toBeNull();
  expect(screen.queryByText(/^Top 1 · MACONDOLAB$/)).toBeNull();
  expect(screen.queryByRole('meter', { name: 'Índice de productividad Unisimón' })).toBeNull();
  expect(screen.getByText('Grupos de investigación adscritos:')).toBeInTheDocument();
  expect(screen.queryByText('Centros de investigación a los que aporta:')).toBeNull();
});

test('author.hero: con todo apagado no queda la lista de datos', async () => {
  await profile({ 'author.hero': { items: [] } });
  await waitFor(() => expect(screen.queryByText('Formación académica')).toBeNull());
  expect(screen.getByRole('heading', { level: 1, name: 'Ana María Pérez' })).toBeInTheDocument();
});

test('author.aside: apagar ODS deja solo perfiles; apagar ambos quita el aside y libera columnas', async () => {
  await profile({ 'author.aside': { items: ['profiles'] } });
  await waitFor(() => expect(screen.queryByText('ODS vinculados:')).toBeNull());
  expect(screen.getByText('Perfiles académicos:')).toBeInTheDocument();
  expect(document.querySelector('aside')).not.toBeNull();
});

test('author.aside: oculto o sin bloques equivale a sin aside', async () => {
  await profile({ 'author.aside': { items: [] } });
  await waitFor(() => expect(document.querySelector('aside')).toBeNull());
  expect(document.querySelector('section.xl\\:col-span-12')).not.toBeNull();
});

test('author.aside: hideable oculta todo el aside', async () => {
  await profile({ 'author.aside': { visible: false } });
  await waitFor(() => expect(document.querySelector('aside')).toBeNull());
  expect(screen.queryByText('Perfiles académicos:')).toBeNull();
  expect(document.querySelector('section.xl\\:col-span-9')).toBeNull();
});

test('author.indicators: apaga KPIs sin tocar las tipologías ni la producción por año', async () => {
  await profile({ 'author.indicators': { items: ['citations'] } });
  await waitFor(() => expect(screen.queryByText('Índice H Scopus')).toBeNull());
  expect(screen.queryByText('Publicaciones indexadas')).toBeNull();
  expect(screen.getByText('Citas en Scopus')).toBeInTheDocument();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeInTheDocument();
  expect(screen.getByText('Producción por año')).toBeInTheDocument();
});

test('author.indicators: ocultar quita el bloque y deja tipologías y author.byYear', async () => {
  await profile({ 'author.indicators': { visible: false } });
  await waitFor(() => expect(screen.queryByText('Citas en Scopus')).toBeNull());
  expect(screen.queryByText('Indicadores científicos y bibliométricos')).toBeNull();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeInTheDocument();
  expect(screen.getByText('Producción por año')).toBeInTheDocument();
});

test('author.typologies: apaga una tipología y el total, y las columnas se ajustan', async () => {
  await profile({ 'author.typologies': { items: ['gnc', 'dti', 'frh'] } });
  await waitFor(() =>
    expect(screen.queryByRole('heading', { level: 3, name: 'Apropiación social del conocimiento' })).toBeNull(),
  );
  expect(screen.queryByText(/Total productos/)).toBeNull();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeInTheDocument();
  const grid = screen.getByRole('heading', { level: 3, name: 'Formación de recurso humano' }).closest(
    'div.grid',
  )!;
  expect(grid.className).toContain('sm:grid-cols-3');
  expect(screen.getByText('Índice H Scopus')).toBeInTheDocument();
});

test('author.typologies: sin config se mantienen las cuatro columnas y el total', async () => {
  await profile(null);
  expect(screen.getByText(/Total productos/)).toBeInTheDocument();
  const grid = screen.getByRole('heading', { level: 3, name: 'Formación de recurso humano' }).closest(
    'div.grid',
  )!;
  expect(grid.className).toContain('grid-cols-1 sm:grid-cols-2 xl:grid-cols-4');
});

test('author.typologies: ocultar quita la sección y deja author.byYear', async () => {
  await profile({ 'author.typologies': { visible: false } });
  await waitFor(() => expect(screen.queryByText('Producción por tipología Minciencias')).toBeNull());
  expect(screen.queryByText(/Total productos/)).toBeNull();
  expect(screen.getByText('Producción por año')).toBeInTheDocument();
  expect(screen.getByText('Índice H Scopus')).toBeInTheDocument();
});

test('author.byYear: ocultar quita solo la producción por año', async () => {
  await profile({ 'author.byYear': { visible: false } });
  await waitFor(() => expect(screen.queryByText('Producción por año')).toBeNull());
  expect(screen.getByText('Índice H Scopus')).toBeInTheDocument();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeInTheDocument();
});

test('sin config publicada: directorio y perfil lo muestran todo', async () => {
  await cards(null);
  const card = document.querySelector('article')!;
  expect(card.querySelectorAll('dt')).toHaveLength(3);
  expect(card.querySelector('[role=meter]')).not.toBeNull();
  expect(card.querySelector('ul[aria-label="Centros de investigación"]')).not.toBeNull();
  expect(card.querySelector('ul[aria-label="Identificadores disponibles"]')).not.toBeNull();
  expect(card.querySelector('dl')).toHaveClass('grid-cols-3');
  expect(dts().slice(0, 4)).toEqual([
    'Investigadores en el ranking',
    'Sénior y Eméritos (Minciencias)',
    'Investigadores Asociados',
    'Investigadores Junior',
  ]);
  expect(screen.getByText('¿Cómo se calcula?')).toBeInTheDocument();
});

test('sin config publicada: el perfil muestra todos los datos', async () => {
  await profile(null);
  for (const text of [
    'Formación académica',
    'Grupo principal',
    'Categoría Minciencias',
    'Top 1 · MACONDOLAB',
    'Grupos de investigación adscritos:',
    'Centros de investigación a los que aporta:',
    'Perfiles académicos:',
    'ODS vinculados:',
    'Índice H Scopus',
    'Publicaciones indexadas',
    'Citas en Scopus',
    'Producción por tipología Minciencias',
    'Producción por año',
  ]) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
  expect(screen.getByRole('meter', { name: 'Índice de productividad Unisimón' })).toBeInTheDocument();
  expect(document.querySelector('section.xl\\:col-span-9')).not.toBeNull();
});
