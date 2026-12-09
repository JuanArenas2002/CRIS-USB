import { act, render, screen } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import i18n, { applyTextOverrides } from '@/i18n';
import es from '@/i18n/locales/es';

const ORIGINAL = es.common.skipToContent;
function Text() {
  const { t } = useTranslation();
  return <p>{t('skipToContent')}</p>;
}

afterEach(async () => {
  applyTextOverrides({});
  await i18n.changeLanguage('es');
});

test('un reemplazo en español cambia el texto ya pintado y no muta el es.ts importado', async () => {
  render(<Text />);
  expect(screen.getByText(ORIGINAL)).toBeInTheDocument();
  act(() => applyTextOverrides({ es: { 'common:skipToContent': 'Saltar ya' } }));
  expect(await screen.findByText('Saltar ya')).toBeInTheDocument();
  expect(es.common.skipToContent).toBe(ORIGINAL);
});

test('un reemplazo en inglés se aplica al cambiar de idioma, sin impedir la descarga del catálogo', async () => {
  // jsdom anuncia en-US y el setup ya lo cargó: se descarga para simular un visitante que aún no lo tiene.
  await i18n.changeLanguage('es');
  for (const ns of Object.keys(es)) i18n.removeResourceBundle('en', ns);
  expect(i18n.hasResourceBundle('en', 'common')).toBe(false);
  applyTextOverrides({ en: { 'common:skipToContent': 'Jump ahead' } });
  expect(i18n.hasResourceBundle('en', 'common')).toBe(false); // sigue sin cargarse
  render(<Text />);
  await act(() => i18n.changeLanguage('en'));
  expect(screen.getByText('Jump ahead')).toBeInTheDocument();
  expect(Object.keys(i18n.getResourceBundle('en', 'common')).length).toBeGreaterThan(1);
});
