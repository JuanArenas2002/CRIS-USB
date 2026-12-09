import { screen, waitFor } from '@testing-library/react';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import {
  fakeCenterRepo,
  fakeGroupRepo,
  fakeProjectRepo,
  fakePublicationRepo,
  fakeRepo,
  makeCenterDetail,
  makeGroupDetail,
  makeProject,
  renderApp,
  renderAppWithConfig,
} from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const CENTER = makeCenterDetail({ website: 'https://centro.example.org' });
const DETAIL = '/centros/1-centro-de-crecimiento-empresarial-macondolab';
const heading = (name: string) => screen.queryByRole('heading', { name });
const text = (name: string) => screen.queryAllByText(name, { selector: 'dt' })[0] ?? null;

const renderDetail = (components: UiConfig['components']) =>
  renderAppWithConfig(
    DETAIL,
    config(components),
    fakeRepo(),
    fakeGroupRepo([makeGroupDetail({ centerIds: [1] })]),
    fakeCenterRepo([CENTER]),
    fakePublicationRepo(),
    fakeProjectRepo([makeProject({ centers: [CENTER.name] })]),
  );

test('centers.hero: apaga estadísticas y deja las demás', async () => {
  renderAppWithConfig('/centros', config({ 'centers.hero': { items: ['active', 'ods'] } }));
  await screen.findByText('Centros activos');
  await waitFor(() => expect(screen.queryByText('Líneas de investigación')).toBeNull());
  expect(screen.queryByText('campus')).toBeNull();
  expect(screen.getByText('ODS atendidos')).toBeInTheDocument();
  expect(document.querySelector('dl')).toHaveClass('sm:grid-cols-2');
});

test('centers.list: apaga columnas en lista y la plantilla se ajusta', async () => {
  renderAppWithConfig('/centros', config({ 'centers.list': { items: ['lines', 'city'] } }));
  await screen.findByText('Logo');
  await waitFor(() => expect(screen.queryByText('Dirección')).toBeNull());
  expect(screen.queryByText('Fundado')).toBeNull();
  expect(screen.queryByText('Estado')).toBeNull();
  expect(screen.getByText('Líneas')).toBeInTheDocument();
  expect(screen.getByText('Sede')).toBeInTheDocument();
  const header = screen.getByText('Logo').parentElement!;
  expect(header.style.getPropertyValue('--cols-lg')).toBe('6.5rem minmax(0,1fr) 5rem 8rem 1.5rem');
});

test('centers.list: apaga datos de la tarjeta y ajusta las columnas de métricas', async () => {
  renderAppWithConfig(
    '/centros?vista=tarjetas',
    config({ 'centers.list': { items: ['lines', 'city', 'ods'] } }),
  );
  await screen.findByText('Centro de investigación');
  await waitFor(() => expect(screen.queryByText('Fundado')).toBeNull());
  expect(screen.queryByText(/Dirección/)).toBeNull();
  expect(screen.getByText('Líneas')).toBeInTheDocument();
  expect(document.querySelector('article dl')).toHaveClass('grid-cols-2');
  expect(screen.getByText('Ver centro')).toBeInTheDocument();
});

test('center.institutional: apaga datos con su etiqueta y el resto sigue', async () => {
  renderDetail({
    'center.institutional': { items: ['code', 'campus', 'director'] },
  });
  await screen.findByText('Información institucional');
  await waitFor(() => expect(text('Sigla')).toBeNull());
  expect(text('Fecha de creación')).toBeNull();
  expect(text('Estado')).toBeNull();
  expect(screen.queryByRole('link', { name: /Página oficial/ })).toBeNull();
  expect(text('Departamento')).toBeNull();
  expect(text('Código DANE')).toBeNull();
  expect(text('Perfiles académicos')).toBeNull();
  expect(text('Código')).not.toBeNull();
  expect(text('Sede')).not.toBeNull();
  expect(text('Director(a)')).not.toBeNull();
});

test('center.institutional: ocultarla quita la sección completa', async () => {
  renderDetail({ 'center.institutional': { visible: false } });
  await screen
    .findByText('Líneas de investigación y ODS vinculados', { selector: 'section' })
    .catch(() => null);
  await waitFor(() => expect(heading('Información institucional')).toBeNull());
  expect(heading('Resoluciones')).not.toBeNull();
});

test('center.institutional: todo apagado quita también el encabezado', async () => {
  renderDetail({ 'center.institutional': { items: [] } });
  await screen.findByRole('heading', { name: 'Resoluciones' });
  await waitFor(() => expect(heading('Información institucional')).toBeNull());
});

test('center.linesOds: apaga ODS y deja las líneas', async () => {
  renderDetail({ 'center.linesOds': { items: ['lines'] } });
  await screen.findByRole('heading', { name: 'Líneas de investigación' });
  await waitFor(() => expect(heading('ODS vinculados')).toBeNull());
  expect(heading('Líneas de investigación')).not.toBeNull();
});

test('center.linesOds: ocultarla no cambia la ficha del resto', async () => {
  renderDetail({ 'center.linesOds': { visible: false } });
  await screen.findByRole('heading', { name: 'Resoluciones' });
  await waitFor(() => expect(heading('Líneas de investigación')).toBeNull());
  expect(heading('ODS vinculados')).toBeNull();
});

test('center.resolutions: apaga tipo, fecha y PDF; el número sigue', async () => {
  renderDetail({ 'center.resolutions': { items: ['description'] } });
  await screen.findByRole('heading', { name: 'Resolucion 2075 2022' });
  await waitFor(() => expect(screen.queryByText('Reconocimiento')).toBeNull());
  expect(screen.queryByText(/Ver resolución/)).toBeNull();
  expect(screen.getByText('Reconocimiento oficial del centro.')).toBeInTheDocument();
});

test('center.resolutions: ocultarla quita la sección', async () => {
  renderDetail({ 'center.resolutions': { visible: false } });
  await screen.findByRole('heading', { name: 'Grupos de investigación' });
  await waitFor(() => expect(heading('Resoluciones')).toBeNull());
});

test('center.groups: ocultarla quita la sección y un dato apagado quita su columna', async () => {
  const view = renderDetail({ 'center.groups': { visible: false } });
  await screen.findByRole('heading', { name: 'Resoluciones' });
  await waitFor(() => expect(heading('Grupos de investigación')).toBeNull());
  view.unmount();

  renderDetail({ 'center.groups': { items: ['lines'] } });
  await screen.findByText('Bioinformática y Salud');
  await waitFor(() => expect(screen.queryByText('Líder')).toBeNull());
  expect(screen.getByText('Líneas')).toBeInTheDocument();
});

test('center.projects: ocultarla quita la sección y un dato apagado quita su columna', async () => {
  const view = renderDetail({ 'center.projects': { visible: false } });
  await screen.findByRole('heading', { name: 'Resoluciones' });
  await waitFor(() => expect(heading('Proyectos destacados Seleccionados')).toBeNull());
  view.unmount();

  renderDetail({ 'center.projects': { items: ['year'] } });
  await screen.findByText(/Programa de fortalecimiento/);
  await waitFor(() => expect(screen.queryByText('Equipo')).toBeNull());
  expect(screen.getByText('Año')).toBeInTheDocument();
});

test('sin config publicada: la ficha y el directorio quedan como el original', async () => {
  const view = renderApp(
    DETAIL,
    fakeRepo(),
    fakeGroupRepo([makeGroupDetail({ centerIds: [1] })]),
    fakeCenterRepo([CENTER]),
    fakePublicationRepo(),
    fakeProjectRepo([makeProject({ centers: [CENTER.name] })]),
  );
  await screen.findByText('Bioinformática y Salud');
  for (const h of [
    'Información institucional',
    'Líneas de investigación',
    'ODS vinculados',
    'Resoluciones',
    'Grupos de investigación',
    'Proyectos destacados Seleccionados',
  ]) {
    expect(heading(h)).not.toBeNull();
  }
  for (const l of ['Sigla', 'Fecha de creación', 'Estado', 'Departamento', 'Código DANE']) {
    expect(text(l)).not.toBeNull();
  }
  expect(screen.getByRole('link', { name: /Página oficial/ })).toBeInTheDocument();
  view.unmount();

  renderApp('/centros', fakeRepo(), fakeGroupRepo(), fakeCenterRepo([CENTER]));
  await screen.findByText('Logo');
  for (const l of ['Dirección', 'Líneas', 'Fundado', 'Sede', 'Estado']) {
    expect(screen.getByText(l)).toBeInTheDocument();
  }
  expect(document.querySelector('dl')).toHaveClass('sm:grid-cols-4');
  expect(screen.getByText('Logo').parentElement!.className).toContain('xl:grid-cols-[6.5rem_');
});
