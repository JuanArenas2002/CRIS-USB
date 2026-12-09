import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { CATALOG_OPTIONS } from '@/domain/ui-config/catalog';
import { EMPTY_CONFIG, type UiConfig } from '@/domain/ui-config/ui-config';
import { Configurable } from '@/presentation/components/ui/Configurable';
import { UiConfigSourceContext, useComponentConfig } from './use-ui-config';

const table = CATALOG_OPTIONS['products.table']!;
const wrap = (source: (() => Promise<UiConfig>) | null, ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <UiConfigSourceContext.Provider value={source}>{ui}</UiConfigSourceContext.Provider>
  </QueryClientProvider>
);

function Probe() {
  const c = useComponentConfig('products.table');
  return <p data-testid="p">{JSON.stringify(c)}</p>;
}
const probe = () => JSON.parse(screen.getByTestId('p').textContent!);

test('sin proveedor: valores originales del catálogo y nada que consultar', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Probe />
      <Configurable id="home.hero">
        <span>hero</span>
      </Configurable>
    </QueryClientProvider>,
  );
  expect(probe()).toEqual({ visible: true, items: table.items!.defaults, limit: table.limit!.default });
  expect(screen.getByText('hero')).toBeInTheDocument();
});

test('con fuente: items, límite y visibilidad resueltos', async () => {
  const config: UiConfig = {
    ...EMPTY_CONFIG,
    components: {
      'products.table': { items: ['title', table.items!.all[1]!], limit: 50 },
      'home.hero': { visible: false },
    },
  };
  render(
    wrap(
      async () => config,
      <>
        <Probe />
        <Configurable id="home.hero">
          <span>hero</span>
        </Configurable>
      </>,
    ),
  );
  await vi.waitFor(() => expect(probe().limit).toBe(50));
  expect(probe().items).toEqual(['title', table.items!.all[1]]);
  expect(screen.queryByText('hero')).not.toBeInTheDocument();
});

test('fuente que falla: se ignora el error y quedan los valores originales', async () => {
  const source = vi.fn(async () => Promise.reject(new Error('caída')));
  render(
    wrap(
      source,
      <>
        <Probe />
        <Configurable id="home.hero">
          <span>hero</span>
        </Configurable>
      </>,
    ),
  );
  await vi.waitFor(() => expect(source).toHaveBeenCalled());
  expect(probe().limit).toBe(table.limit!.default);
  expect(screen.getByText('hero')).toBeInTheDocument();
});
