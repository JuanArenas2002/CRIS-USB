import { screen, waitFor } from '@testing-library/react';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import {
  fakeCenterRepo,
  fakeGroupRepo,
  fakeProjectRepo,
  fakePublicationRepo,
  fakeRelationsRepo,
  fakeRepo,
  makeGroupDetail,
  makeProject,
  makePublication,
  renderApp,
  renderAppWithConfig,
} from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const ORIGINAL = [
  'Proyectos destacados Seleccionados',
  'Grupos de investigación',
  'Publicaciones científicas',
  'Países con coautoría',
];
const labels = () => [...document.querySelectorAll('dt')].map((dt) => dt.firstChild?.textContent);

const publications = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    makePublication({
      eid: `eid-${i}`,
      doi: `10.1/${i}`,
      title: `Publicación ${i}`,
      year: 2000 + i,
      rank: i + 1,
    }),
  );

const countries = (n: number) => ({
  countries: Array.from({ length: n }, (_, i) => ({
    iso2: 'CO',
    iso3: `C${String(i).padStart(2, '0')}`,
    isoNumeric: String(100 + i),
    country: `Pais ${i}`,
    local: false,
    publications: 100 - i,
    citations: 10,
  })),
});

const topItems = () => document.querySelectorAll('ol > li');

test('portada: ocultar home.territory quita esa sección y el resto sigue', async () => {
  renderAppWithConfig('/', config({ 'home.territory': { visible: false } }));
  await screen.findByRole('heading', { name: 'Producción científica' });
  await waitFor(() => expect(document.getElementById('territory-title')).toBeNull());
  expect(document.getElementById('home-title')).not.toBeNull();
  expect(document.getElementById('indicators-title')).not.toBeNull();
  expect(document.getElementById('recent-title')).not.toBeNull();
});

test('portada: home.indicators respeta el orden y la selección', async () => {
  renderAppWithConfig('/', config({ 'home.indicators': { items: ['products', 'projects'] } }));
  await waitFor(() => expect(labels()).toEqual([ORIGINAL[2], ORIGINAL[0]]));
});

test('portada: home.recent limita las publicaciones mostradas', async () => {
  renderAppWithConfig(
    '/',
    config({ 'home.recent': { limit: 2 } }),
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(publications(8)),
  );
  await waitFor(() =>
    expect(document.querySelectorAll('section[aria-labelledby=recent-title] article')).toHaveLength(2),
  );
});

test('relacionamiento: relations.top limita los países de la lista', async () => {
  renderAppWithConfig(
    '/relacionamiento',
    config({ 'relations.top': { limit: 3 } }),
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo(),
    fakeRelationsRepo(countries(12)),
  );
  await waitFor(() => expect(topItems().length).toBeGreaterThan(0));
  await waitFor(() => expect(topItems()).toHaveLength(3));
});

test('ficha de grupo: group.lines limita las líneas visibles', async () => {
  const lines = Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    code: `LG${i}`,
    name: `Línea ${i}`,
    objective: null,
    achievements: null,
    impact: null,
  }));
  renderAppWithConfig(
    '/grupos/1-bioinformatica-y-salud',
    config({ 'group.lines': { limit: 3 } }),
    fakeRepo(),
    fakeGroupRepo([makeGroupDetail({ lines })]),
  );
  await waitFor(() => expect(document.querySelectorAll('details.group\\/line')).toHaveLength(3));
});

test('ficha de proyecto: project.team limita el equipo visible', async () => {
  const team = Array.from({ length: 8 }, (_, i) => ({ name: `MIEMBRO ${i}`, role: null }));
  renderAppWithConfig(
    '/proyectos/3-programa-de-fortalecimiento-a-organizaciones-de-cuidado-comunitario',
    config({ 'project.team': { limit: 3 } }),
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo([makeProject({ team })]),
  );
  await waitFor(() => expect(document.querySelectorAll('#project-team li')).toHaveLength(3));
});

test('sin config publicada todo queda como el original', async () => {
  renderApp('/');
  await waitFor(() => expect(labels()).toEqual(ORIGINAL));
  expect(document.getElementById('territory-title')).not.toBeNull();
});

test('sin config publicada: 10 países (relacionamiento)', async () => {
  renderApp(
    '/relacionamiento',
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo(),
    fakeRelationsRepo(countries(12)),
  );
  await waitFor(() => expect(topItems()).toHaveLength(10));
});

test('sin config publicada: portada con 4 recientes', async () => {
  renderApp('/', fakeRepo(), fakeGroupRepo(), fakeCenterRepo(), fakePublicationRepo(publications(8)));
  await waitFor(() =>
    expect(document.querySelectorAll('section[aria-labelledby=recent-title] article')).toHaveLength(4),
  );
});

test('sin config publicada: 6 líneas visibles', async () => {
  const lines = Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    code: `LG${i}`,
    name: `Línea ${i}`,
    objective: null,
    achievements: null,
    impact: null,
  }));
  renderApp('/grupos/1-bioinformatica-y-salud', fakeRepo(), fakeGroupRepo([makeGroupDetail({ lines })]));
  await waitFor(() => expect(document.querySelectorAll('details.group\\/line')).toHaveLength(6));
});
