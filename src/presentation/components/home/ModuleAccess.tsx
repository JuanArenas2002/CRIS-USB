import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { HOME_AREAS_ID } from '@/presentation/components/home/HomeHero';
import { BrandIcon, MODULE_MARKER } from '@/presentation/components/ui/BrandIcon';
import { useShown } from '@/presentation/hooks/use-ui-config';
import type { ResearchIndicatorMap } from '@/presentation/hooks/use-research-indicators';
import { NAV_ITEMS } from '@/shared/navigation';

/** Las seis áreas del portal, con la cifra de cada módulo. Su estado se ve en los indicadores. */
/** wide: ocupa toda la fila (cuando «Producción científica» está oculta) y reparte las áreas en columnas. */
export function ModuleAccess({
  indicators,
  wide = false,
}: {
  indicators: ResearchIndicatorMap;
  wide?: boolean;
}) {
  const { t } = useTranslation(['home', 'common']);
  const show = useShown('home.areas');
  const items = NAV_ITEMS.filter((item) => show(item.key));
  if (!items.length) return null;
  return (
    <aside
      id={HOME_AREAS_ID}
      aria-labelledby="areas-title"
      className={`scroll-mt-24 rounded-2xl border border-border-subtle bg-surface-container-lowest p-6 shadow-sm sm:p-7 ${wide ? 'lg:col-span-12' : 'lg:col-span-4'}`}
    >
      <h2
        id="areas-title"
        className="mb-4 border-b border-surface-container pb-3 text-headline-sm font-bold text-primary-container"
      >
        {t('areas.title')}
      </h2>
      <ul className={wide ? 'grid gap-1 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-1'}>
        {items.map((item) => {
          const indicator = indicators[item.key];
          return (
            <li key={item.key}>
              <Link
                to={item.to}
                className="group flex min-h-14 items-center gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-badge-sage-bg"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-secondary ring-2 ring-secondary/30 transition-colors group-hover:bg-primary-container group-hover:text-on-primary group-hover:ring-primary-container">
                  <BrandIcon name={MODULE_MARKER[item.key]} className="text-[28px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-body-sm font-semibold text-on-surface group-hover:text-primary-container">
                    {t(`common:nav.items.${item.key}.label`)}
                  </span>
                  <span className="block min-h-4 text-label-md text-neutral-muted">
                    {indicator.status === 'ready' ? indicator.detail : null}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
