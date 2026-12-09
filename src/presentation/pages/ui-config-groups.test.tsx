import { screen, waitFor } from '@testing-library/react';
import type { UiConfig } from '@/domain/ui-config/ui-config';
import { fakeGroupRepo, fakeRepo, makeGroupDetail, renderApp, renderAppWithConfig } from '@/test-utils';

const config = (components: UiConfig['components']): UiConfig => ({ components, texts: {} });

const GROUP_URL = '/grupos/1-bioinformatica-y-salud';
const text = () => document.body.textContent ?? '';
const dts = () => [...document.querySelectorAll('dt')].map((dt) => dt.textContent?.trim());
const cardDts = () =>
  [...document.querySelectorAll('article dt')].map((dt) => dt.textContent?.trim().replace(/^\S+\s/, ''));
const renderGroups = (url: string, components: UiConfig['components']) =>
  renderAppWithConfig(url, config(components), fakeRepo(), fakeGroupRepo());
const renderGroup = (components: UiConfig['components']) => renderGroups(GROUP_URL, components);

async function groupLoaded() {
  await screen.findByRole('heading', { level: 1, name: 'Bioinformática y Salud' });
}

test('grupos: groups.hero muestra solo los datos activos', async () => {
  renderGroups('/grupos', { 'groups.hero': { items: ['active', 'bc'] } });
  await waitFor(() => expect(dts()).toEqual(['Grupos activos', 'Categorías B y C']));
});

test('grupos: groups.hero sin ningún dato oculta el bloque de cifras', async () => {
  renderGroups('/grupos', { 'groups.hero': { items: [] } });
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => expect(dts()).toEqual([]));
});

test('grupos: groups.list quita columnas y ajusta la plantilla del encabezado y la fila', async () => {
  renderGroups('/grupos', { 'groups.list': { items: ['lines', 'city'] } });
  await screen.findByText('Cat.');
  await waitFor(() => expect(text()).not.toContain('Fundado'));
  const header = [...document.querySelectorAll('div[aria-hidden="true"]')].find((d) =>
    d.textContent?.includes('Cat.'),
  ) as HTMLElement;
  expect(header.textContent).toContain('Líneas');
  expect(header.textContent).toContain('Sede');
  expect(header.textContent).not.toContain('Líder');
  expect(header.textContent).not.toContain('Interinstitucional');
  const lg = '3.25rem minmax(0,1fr) 5rem 9rem 1.5rem';
  expect(header.style.getPropertyValue('--group-cols-lg')).toBe(lg);
  const row = document.querySelector('ul.divide-y > li') as HTMLElement;
  expect(row.style.getPropertyValue('--group-cols-lg')).toBe(lg);
});

test('grupos: groups.cards oculta datos de la tarjeta y ajusta las métricas', async () => {
  renderGroups('/grupos?vista=tarjetas', { 'groups.cards': { items: ['lines', 'founded'] } });
  await waitFor(() => expect(cardDts()).toEqual(['Líneas', 'Fundado']));
  expect(text()).not.toContain('Líder:');
  expect(document.querySelector('article dl')!.className).toContain('grid-cols-2');
});

test('ficha de grupo: group.header oculta GrupLAC y deja el PDF', async () => {
  renderGroup({ 'group.header': { items: ['pdf'] } });
  await groupLoaded();
  expect(screen.getByText('Descargar ficha PDF')).toBeTruthy();
  expect(screen.queryByText('Ver en GrupLAC')).toBeNull();
});

test('ficha de grupo: group.header sin datos quita las acciones', async () => {
  renderGroup({ 'group.header': { items: [] } });
  await groupLoaded();
  expect(screen.queryByText('Descargar ficha PDF')).toBeNull();
  expect(screen.queryByText('Ver en GrupLAC')).toBeNull();
});

test('ficha de grupo: group.institutional muestra solo los campos activos y sin columnas vacías', async () => {
  renderGroup({ 'group.institutional': { items: ['code', 'type'] } });
  await groupLoaded();
  expect(screen.getByText('Información institucional')).toBeTruthy();
  expect(dts()).toContain('Código GrupLAC');
  expect(dts()).toContain('Tipo de grupo');
  expect(dts()).not.toContain('Año de creación');
  expect(dts()).not.toContain('Estado');
  expect(dts()).not.toContain('Sede académica');
  expect(screen.queryByText('Estructura')).toBeNull();
});

test('ficha de grupo: group.institutional con todo apagado quita el bloque y su encabezado', async () => {
  renderGroup({ 'group.institutional': { items: [] } });
  await groupLoaded();
  expect(screen.queryByText('Información institucional')).toBeNull();
  expect(document.querySelector('section[aria-label="Indicadores del grupo"]')).not.toBeNull();
});

test('ficha de grupo: group.institutional oculto quita la sección completa', async () => {
  renderGroup({ 'group.institutional': { visible: false } });
  await groupLoaded();
  expect(screen.queryByText('Información institucional')).toBeNull();
  expect(document.querySelector('section[aria-label="Indicadores del grupo"]')).not.toBeNull();
});

test('ficha de grupo: group.indicators muestra solo los KPI activos y ajusta columnas', async () => {
  renderGroup({ 'group.indicators': { items: ['members', 'total'] } });
  await groupLoaded();
  const section = document.querySelector('section[aria-label="Indicadores del grupo"]')!;
  expect(section.textContent).toContain('Integrantes');
  expect(section.textContent).toContain('Producción total');
  expect(section.textContent).not.toContain('Trayectoria');
  expect(section.textContent).not.toContain('Publicaciones');
  expect(section.className).toContain('lg:grid-cols-2');
});

test('ficha de grupo: group.indicators oculto quita la sección', async () => {
  renderGroup({ 'group.indicators': { visible: false } });
  await groupLoaded();
  expect(document.querySelector('section[aria-label="Indicadores del grupo"]')).toBeNull();
  expect(screen.getByText('Información institucional')).toBeTruthy();
});

test('ficha de grupo: group.ods oculto quita el título y la lista, y las líneas siguen', async () => {
  renderGroup({ 'group.ods': { visible: false } });
  await groupLoaded();
  expect(screen.queryByText('ODS vinculados')).toBeNull();
  expect(screen.getByText('Líneas de investigación')).toBeTruthy();
});

test('ficha de grupo: group.timeline oculto quita el histórico', async () => {
  renderGroup({ 'group.timeline': { visible: false } });
  await groupLoaded();
  expect(screen.queryByText('Histórico de clasificación Minciencias')).toBeNull();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeTruthy();
});

test('ficha de grupo: group.typologies apaga una tipología y ajusta columnas', async () => {
  renderGroup({ 'group.typologies': { items: ['gnc', 'dti', 'frh'] } });
  await groupLoaded();
  expect(screen.getByText('Producción por tipología Minciencias')).toBeTruthy();
  expect(screen.getByRole('heading', { level: 3, name: 'Generación de nuevo conocimiento' })).toBeTruthy();
  expect(screen.queryByRole('heading', { level: 3, name: 'Apropiación social del conocimiento' })).toBeNull();
  const grid = screen.getByRole('heading', { level: 3, name: 'Formación de recurso humano' }).closest(
    'div.grid',
  )!;
  expect(grid.className).toContain('sm:grid-cols-3');
});

test('ficha de grupo: group.typologies oculto quita la sección', async () => {
  renderGroup({ 'group.typologies': { visible: false } });
  await groupLoaded();
  expect(screen.queryByText('Producción por tipología Minciencias')).toBeNull();
  expect(screen.getByText('Información institucional')).toBeTruthy();
});

test('ficha de grupo: group.members oculto quita la pestaña y el panel, y el perfil sigue activo', async () => {
  renderGroups(`${GROUP_URL}?tab=integrantes`, { 'group.members': { visible: false } });
  await groupLoaded();
  expect(screen.queryByRole('tab', { name: /Integrantes/ })).toBeNull();
  expect(document.getElementById('panel-integrantes')).toBeNull();
  expect(document.getElementById('panel-perfil')!.hidden).toBe(false);
});

test('ficha de grupo: group.members muestra solo los datos activos de cada integrante', async () => {
  renderGroup({ 'group.members': { items: ['category'] } });
  await groupLoaded();
  const panel = document.getElementById('panel-integrantes')!;
  await waitFor(() => expect(panel.textContent).toContain('Categoría:'));
  expect(panel.textContent).not.toContain('Perfiles:');
  expect(panel.textContent).not.toContain('Unisimón');
  expect(panel.textContent).not.toContain('Ver perfil del investigador');
  expect(panel.textContent).not.toContain('Doctorado');
});

test('ficha de grupo: group.members con todo apagado quita la franja de datos y el enlace', async () => {
  renderGroup({ 'group.members': { items: [] } });
  await groupLoaded();
  const panel = document.getElementById('panel-integrantes')!;
  await waitFor(() => expect(panel.querySelector('li h3')).not.toBeNull());
  expect(panel.textContent).not.toContain('Categoría:');
  expect(panel.textContent).not.toContain('Unisimón');
  expect(panel.querySelector('li a')).toBeNull();
});

describe('sin config publicada', () => {
  test('lista de grupos con todas las columnas y cifras', async () => {
    renderApp('/grupos');
    await waitFor(() =>
      expect(dts()).toEqual(['Grupos activos', 'Categoría A1', 'Categoría A', 'Categorías B y C']),
    );
    await screen.findByText('Cat.');
    const header = [...document.querySelectorAll('div[aria-hidden="true"]')].find((d) =>
      d.textContent?.includes('Cat.'),
    ) as HTMLElement;
    for (const label of ['Líder', 'Interinstitucional', 'Líneas', 'Fundado', 'Sede'])
      expect(header.textContent).toContain(label);
    expect(header.style.getPropertyValue('--group-cols-xl')).toBe(
      '3.25rem minmax(0,1fr) 14rem 9.5rem 5rem 5rem 9rem 1.5rem',
    );
  });

  test('tarjetas con las tres métricas', async () => {
    renderApp('/grupos?vista=tarjetas');
    await waitFor(() => expect(cardDts()).toEqual(['Líneas', 'Fundado', 'Sede']));
    expect(document.querySelector('article dl')!.className).toContain('grid-cols-3');
  });

  test('ficha de grupo completa', async () => {
    renderApp(GROUP_URL, fakeRepo(), fakeGroupRepo([makeGroupDetail()]));
    await groupLoaded();
    expect(screen.getByText('Ver en GrupLAC')).toBeTruthy();
    expect(screen.getByText('Descargar ficha PDF')).toBeTruthy();
    expect(screen.getByText('Información institucional')).toBeTruthy();
    expect(screen.getByText('ODS vinculados')).toBeTruthy();
    expect(screen.getByText('Histórico de clasificación Minciencias')).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Integrantes/ })).toBeTruthy();
    const section = document.querySelector('section[aria-label="Indicadores del grupo"]')!;
    expect(section.className).toContain('lg:grid-cols-4');
  });
});
