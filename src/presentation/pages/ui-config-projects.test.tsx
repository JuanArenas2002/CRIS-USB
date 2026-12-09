import { screen, waitFor } from '@testing-library/react';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import {
  fakeCenterRepo,
  fakeGroupRepo,
  fakeProjectRepo,
  fakePublicationRepo,
  fakeRepo,
  makeProject,
  renderApp,
  renderAppWithConfig,
} from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const PROJECT_URL = '/proyectos/3-programa-de-fortalecimiento-a-organizaciones-de-cuidado-comunitario';
const project = makeProject({
  photoUrl: '/foto.jpg',
  gallery: [{ url: '/g1.jpg' }] as never,
  solution: 'Una solución.',
  beneficiaries: 'Comunidades.',
  results: 'Resultados obtenidos.',
  allies: 'Aliado X',
  team: [{ name: 'PEREZ JUAN', role: 'Investigador principal' }],
});

const renderProject = async (components: UiConfig['components']) => {
  const view = renderAppWithConfig(
    PROJECT_URL,
    config(components),
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo([project]),
  );
  await screen.findByRole('heading', { name: 'Productos asociados' });
  return view;
};

const heading = (name: string) => screen.queryByRole('heading', { name });

const renderList = (components: UiConfig['components']) =>
  renderAppWithConfig(
    '/proyectos',
    config(components),
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo([project]),
  );

const headerLabels = () =>
  [...document.querySelectorAll('div[aria-hidden="true"].uppercase > span')].map((s) => s.textContent);

test('projects.hero: oculta las cifras apagadas y ajusta las columnas', async () => {
  renderList({ 'projects.hero': { items: ['total', 'products'] } });
  await waitFor(() => expect(screen.queryByText('En ejecución', { selector: 'dt' })).toBeNull());
  expect(screen.getByText('Proyectos destacados')).toBeTruthy();
  expect(screen.getByText('Productos generados')).toBeTruthy();
  expect(screen.queryByText('Centros participantes')).toBeNull();
  expect(document.querySelector('dl')?.className).toContain('sm:grid-cols-2');
});

test('projects.hero: con todas apagadas desaparece el bloque', async () => {
  renderList({ 'projects.hero': { items: [] } });
  await waitFor(() => expect(document.querySelector('dl')).toBeNull());
});

test('projects.list: oculta columnas apagadas en cabecera y filas; el título sigue', async () => {
  renderList({ 'projects.list': { items: ['year', 'status'] } });
  await waitFor(() => expect(headerLabels()).toEqual(['Proyecto', 'Año', 'Estado', '']));
  expect(
    screen.getAllByText('Programa de fortalecimiento a organizaciones de cuidado comunitario'),
  ).not.toHaveLength(0);
  expect(screen.queryByText('Investigador principal')).toBeNull();
  const row = document.querySelector('ul.divide-y > li') as HTMLElement;
  expect(row.style.getPropertyValue('--project-cols')).toBe('minmax(0,1fr) 4rem 3.5rem 8rem');
  expect(row.querySelector('img')).toBeNull();
});

test('project.hero: oculta foto, territorio y estado', async () => {
  await renderProject({ 'project.hero': { items: ['photo'] } });
  await waitFor(() => expect(screen.queryByText('Nacional')).toBeNull());
  expect(screen.queryByText('En ejecución')).toBeNull();
  expect(
    screen.getByAltText(
      'Foto principal del proyecto Programa de fortalecimiento a organizaciones de cuidado comunitario',
    ),
  ).toBeTruthy();
});

test('project.hero: apaga los recursos movilizados; el financiador sigue', async () => {
  await renderProject({ 'project.hero': { items: ['area', 'period', 'funder'] } });
  await waitFor(() => expect(screen.queryByText('$1.126.642.650')).toBeNull());
  expect(screen.queryByText('Recursos movilizados')).toBeNull();
  expect(screen.getByText('ONU Mujeres')).toBeTruthy();
  expect(screen.queryByRole('progressbar')).toBeNull();
});

test('project.hero: sin financiador, los recursos van en su tarjeta; sin datos no hay sección', async () => {
  const { unmount } = await renderProject({ 'project.hero': { items: ['resources'] } });
  await waitFor(() => expect(screen.queryByText('ONU Mujeres')).toBeNull());
  expect(screen.getByText('$1.126.642.650')).toBeTruthy();
  unmount();
  await renderProject({ 'project.hero': { items: [] } });
  await waitFor(() => expect(heading('Información institucional')).toBeNull());
});

test('project.framework: oculta ítems sueltos y el resto sigue', async () => {
  await renderProject({ 'project.framework': { items: ['objective', 'solution', 'evidence'] } });
  await waitFor(() => expect(heading('Alineación con los ODS')).toBeNull());
  expect(heading('Objetivo general')).not.toBeNull();
  expect(heading('Solución propuesta')).not.toBeNull();
  expect(heading('Evidencias')).not.toBeNull();
  expect(heading('Problema')).toBeNull();
  expect(heading('Beneficiarios')).toBeNull();
  expect(heading('Resultados')).toBeNull();
});

test('project.framework: oculta la sección completa', async () => {
  await renderProject({ 'project.framework': { visible: false } });
  await waitFor(() => expect(heading('Marco y objetivos')).toBeNull());
  expect(heading('Registro fotográfico')).not.toBeNull();
});

test('project.gallery: oculta la galería', async () => {
  await renderProject({ 'project.gallery': { visible: false } });
  await waitFor(() => expect(heading('Registro fotográfico')).toBeNull());
  expect(heading('Marco y objetivos')).not.toBeNull();
});

test('project.related: oculta aliados y centros; equipo y grupos siguen', async () => {
  await renderProject({ 'project.related': { items: ['team', 'groups'] } });
  await waitFor(() => expect(heading('Centros participantes')).toBeNull());
  expect(screen.queryByText('Aliados')).toBeNull();
  expect(heading('Líderes del proyecto')).not.toBeNull();
  expect(heading('Grupos de investigación vinculados')).not.toBeNull();
});

test('project.related: sin ningún ítem desaparece el bloque; hideable lo oculta', async () => {
  const { unmount } = await renderProject({ 'project.related': { items: [] } });
  await waitFor(() => expect(heading('Equipo, grupos y centros')).toBeNull());
  unmount();
  await renderProject({ 'project.related': { visible: false } });
  await waitFor(() => expect(heading('Equipo, grupos y centros')).toBeNull());
  expect(heading('Productos asociados')).not.toBeNull();
});

test('products.activeFilters: oculta el resumen de filtros', async () => {
  renderAppWithConfig('/productos', config({ 'products.activeFilters': { visible: false } }));
  await waitFor(() => expect(screen.queryByText(/Filtros activos/)).toBeNull());
  expect(document.getElementById('products-list-title')).not.toBeNull();
});

test('home.areas: oculta áreas apagadas, y el bloque si todas lo están', async () => {
  const { unmount } = renderAppWithConfig('/', config({ 'home.areas': { items: ['projects', 'products'] } }));
  await waitFor(() => expect(document.querySelectorAll('#areas-title ~ ul > li')).toHaveLength(2));
  unmount();
  renderAppWithConfig('/', config({ 'home.areas': { items: [] } }));
  await waitFor(() => expect(document.getElementById('areas-title')).toBeNull());
  expect(document.getElementById('recent-title')).not.toBeNull();
});

test('home.areas: oculta el bloque con visible false', async () => {
  renderAppWithConfig('/', config({ 'home.areas': { visible: false } }));
  await waitFor(() => expect(document.getElementById('areas-title')).toBeNull());
  // Sin las áreas, «Producción científica» ocupa toda la fila.
  expect(document.getElementById('recent-title')?.closest('.lg\\:col-span-12')).not.toBeNull();
});

test('home.recent oculto: «Explora la investigación» sigue, a todo el ancho', async () => {
  renderAppWithConfig('/', config({ 'home.recent': { visible: false } }));
  await waitFor(() => expect(document.getElementById('recent-title')).toBeNull());
  const areas = document.getElementById('areas-title')!.closest('aside')!;
  expect(areas.className).toContain('lg:col-span-12');
  expect(areas.querySelectorAll('ul > li')).toHaveLength(6);
});

test('home.recent y home.areas ocultos: no queda la sección', async () => {
  renderAppWithConfig('/', config({ 'home.recent': { visible: false }, 'home.areas': { visible: false } }));
  await waitFor(() => expect(document.getElementById('areas-title')).toBeNull());
  expect(document.getElementById('recent-title')).toBeNull();
});

test('sin config publicada todo sigue visible', async () => {
  renderApp(
    '/proyectos',
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo([project]),
  );
  await waitFor(() =>
    expect(headerLabels()).toEqual(['Foto', 'Proyecto', 'Investigadores', 'Centro', 'Año', 'Estado', '']),
  );
  expect(document.querySelectorAll('dl > div')).toHaveLength(4);
  expect((document.querySelector('ul.divide-y > li') as HTMLElement).className).toContain(
    'lg:grid-cols-[8rem_minmax(0,1fr)_12rem_9rem_4rem_3.5rem_8rem]',
  );
});

test('sin config publicada: ficha de proyecto completa', async () => {
  renderApp(
    PROJECT_URL,
    fakeRepo(),
    fakeGroupRepo(),
    fakeCenterRepo(),
    fakePublicationRepo(),
    fakeProjectRepo([project]),
  );
  await screen.findByRole('heading', { name: 'Marco y objetivos' });
  for (const h of [
    'Objetivo general',
    'Problema',
    'Solución propuesta',
    'Beneficiarios',
    'Resultados',
    'Evidencias',
    'Alineación con los ODS',
    'Registro fotográfico',
    'Líderes del proyecto',
    'Grupos de investigación vinculados',
    'Centros participantes',
  ])
    expect(heading(h)).not.toBeNull();
  expect(screen.getByText('Aliado X')).toBeTruthy();
});
