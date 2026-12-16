import { screen, waitFor, within } from '@testing-library/react';
import { renderApp, renderAppWithConfig } from '@/test-utils';

const links = (name: string) =>
  within(screen.getByRole('navigation', { name }))
    .getAllByRole('link')
    .map((a) => a.textContent?.trim());

test('layout.header: sin config, el menú completo', async () => {
  renderApp('/');
  const nav = await screen.findByRole('navigation', { name: 'Principal' });
  expect(within(nav).getAllByRole('link')).toHaveLength(9);
  expect(screen.getAllByRole('link', { name: 'Contactar' }).length).toBeGreaterThan(0);
});

test('layout.header: apaga opciones del menú, el contacto y el idioma en escritorio y móvil', async () => {
  renderAppWithConfig('/', {
    components: { 'layout.header': { items: ['groups', 'projects', 'news'] } },
    texts: {},
  });
  await waitFor(() => expect(links('Principal')).toEqual(['Grupos', 'Proyectos', 'Noticias']));
  expect(links('Principal (móvil)')).toEqual(['Grupos', 'Proyectos', 'Noticias']);
  const header = within(document.querySelector('header')!);
  expect(header.queryByRole('link', { name: 'Contactar' })).toBeNull();
  expect(header.queryByRole('link', { name: /Iraka/ })).toBeNull();
  expect(header.queryByRole('link', { name: /Unisimon Global/ })).toBeNull();
});

test('layout.header: el selector de idioma aparece sin config y se apaga si items no incluye language', async () => {
  const { unmount } = renderApp('/');
  expect((await screen.findAllByLabelText('Idioma: Español')).length).toBeGreaterThan(0);
  unmount();

  renderAppWithConfig('/', {
    components: { 'layout.header': { items: ['groups', 'projects', 'news'] } },
    texts: {},
  });
  await waitFor(() => expect(links('Principal')).toEqual(['Grupos', 'Proyectos', 'Noticias']));
  expect(screen.queryByLabelText('Idioma: Español')).toBeNull();
});
