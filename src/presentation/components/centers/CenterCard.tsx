import { withBaseUrl } from '@/shared/base';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { authorSlug, displayName } from '@/domain/authors/author';
import type { Center } from '@/domain/centers/center';
import { odsOf, type OdsId } from '@/domain/ods/ods';
import { Icon } from '@/presentation/components/ui/Icon';
import { BrandIcon } from '@/presentation/components/ui/BrandIcon';
import { useShown } from '@/presentation/hooks/use-ui-config';

export const centerPath = (c: Pick<Center, 'id' | 'name'>) => `/centros/${authorSlug(c)}`;

/**
 * Estado del centro como icono (check verde = activo); el texto va en un tooltip (hover y foco) y
 * para lectores de pantalla. `relative z-10`: por encima del enlace que cubre filas y tarjetas.
 */
export function CenterStatus({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const { t } = useTranslation('centers');
  const box = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  return (
    <span className="group/status relative z-10 inline-flex">
      <span
        tabIndex={0}
        className={`flex ${box} items-center justify-center rounded-full bg-badge-sage-bg text-secondary focus-visible:outline-2 focus-visible:outline-secondary`}
      >
        <Icon name="check_circle" className={size === 'sm' ? 'text-[17px]' : 'text-[20px]'} />
        <span className="sr-only">{t('active')}</span>
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 rounded-md bg-surface-dark-forest px-2.5 py-1 text-label-sm font-semibold whitespace-nowrap text-on-primary opacity-0 shadow-md ring-1 ring-white/20 transition-opacity group-focus-within/status:opacity-100 group-hover/status:opacity-100"
      >
        {t('active')}
      </span>
    </span>
  );
}

/** Chips de ODS con el color oficial de cada objetivo; los que no caben se resumen en "+N". */
export function OdsChips({ ods, max = 3 }: { ods: OdsId[]; max?: number }) {
  const { t } = useTranslation(['centers', 'groups']);
  if (!ods.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {ods.slice(0, max).map((id) => (
        <li
          key={id}
          title={t(`groups:ods.names.goal${id}.name`)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D6] bg-white px-2 py-0.5 text-label-sm text-neutral-muted"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: odsOf(id).color }}
          />
          <span className="font-semibold text-on-surface">
            {t('groups:ods.prefix')} {id}
          </span>
          {t(`groups:ods.names.goal${id}.short`)}
        </li>
      ))}
      {ods.length > max ? (
        <li className="inline-flex items-center rounded-full bg-surface-cream-alt px-2 py-0.5 text-label-sm font-semibold text-on-surface-variant">
          {t('card.moreOds', { count: ods.length - max })}
        </li>
      ) : null}
    </ul>
  );
}

const METRIC_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

/** Tarjeta del directorio: misma anatomía que GroupCard (la sigla ocupa el lugar de la categoría). */
export function CenterCard({ center: c }: { center: Center }) {
  const { t } = useTranslation('centers');
  const show = useShown('centers.list');
  const metrics = [
    { key: 'lines', icon: 'link', label: t('card.lines'), value: c.linesCount || '—' },
    { key: 'founded', icon: 'event', label: t('card.founded'), value: c.foundedYear ?? '—' },
    { key: 'city', icon: 'location_on', label: t('card.city'), value: c.city ? displayName(c.city) : '—' },
  ].filter((m) => show(m.key));

  return (
    <article className="group relative flex flex-col justify-between rounded-[24px] bg-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(21,71,52,0.06),0_2px_6px_-1px_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_-4px_rgba(21,71,52,0.12)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex flex-col">
        <div className="relative overflow-hidden rounded-[20px] bg-surface-dark-forest p-5 text-on-primary">
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-label-sm tracking-wider text-primary-fixed-dim uppercase">
                {t('card.label')}
              </span>
              {/* Con logo, el logo ocupa el lugar de la sigla. */}
              {c.logoUrl ? (
                <img
                  src={withBaseUrl(c.logoUrl)}
                  alt={t('detail.logoAlt', { name: c.acronym ?? c.name })}
                  loading="lazy"
                  className="mt-2 h-16 w-auto max-w-full self-start rounded-xl bg-white object-contain p-1.5"
                />
              ) : (
                <span
                  className={`mt-2 truncate leading-[30px] font-bold tracking-tight text-secondary-fixed ${
                    (c.acronym ?? c.code).length > 8 ? 'text-[24px]' : 'text-[30px]'
                  }`}
                >
                  {c.acronym ?? c.code}
                </span>
              )}
            </div>
            <BrandIcon name="foco" className="text-[40px] text-tertiary-fixed/80" />
          </div>
          <div className="relative mt-4 flex items-center justify-between gap-2">
            <p className="inline-flex rounded-full bg-primary-container/90 px-3 py-1 text-label-sm font-semibold tracking-wide">
              {c.code}
            </p>
            {show('status') && <CenterStatus size="sm" />}
          </div>
        </div>

        <div className="pt-4 pb-2">
          <h3 className="text-headline-sm font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary">
            {/* El enlace del título cubre toda la tarjeta. */}
            <Link
              to={centerPath(c)}
              className="after:absolute after:inset-0 after:rounded-[24px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-secondary"
            >
              {c.name}
            </Link>
          </h3>
          {show('director') && c.director ? (
            <p className="mt-2 flex items-center gap-1.5 text-body-sm text-neutral-muted">
              <Icon name="person" className="text-[18px] text-primary" />
              <span>
                {t('card.director')}:{' '}
                <span className="font-semibold text-on-surface">{displayName(c.director.name)}</span>
              </span>
            </p>
          ) : null}
          {show('ods') && (
            <div className="mt-3">
              <OdsChips ods={c.ods} />
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {metrics.length > 0 && (
          <dl className={`grid ${METRIC_COLS[metrics.length]} gap-2 rounded-[14px] bg-metric-bg p-3`}>
            {metrics.map((m, i) => (
              <div
                key={m.label}
                className={`flex min-w-0 flex-col ${i ? 'border-l border-surface-container pl-3' : ''}`}
              >
                <dt className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-neutral-muted uppercase">
                  <Icon name={m.icon} className="text-[14px] text-secondary" /> {m.label}
                </dt>
                <dd
                  className="mt-0.5 line-clamp-1 text-[15px] leading-tight font-bold text-on-surface"
                  title={String(m.value)}
                >
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <span
          aria-hidden="true"
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-label-md font-semibold text-surface-container-lowest transition-colors group-hover:bg-secondary"
        >
          {t('card.view')} <Icon name="arrow_forward" className="text-[16px]" />
        </span>
      </div>
    </article>
  );
}

const COLS =
  'lg:grid-cols-[6.5rem_minmax(0,1fr)_13rem_5rem_5rem_8rem_1.5rem] xl:grid-cols-[6.5rem_minmax(0,1fr)_14rem_5rem_5rem_9rem_7rem_1.5rem]';
const COLS_VAR = 'lg:grid-cols-(--cols-lg) xl:grid-cols-(--cols-xl)';

/**
 * Plantilla de columnas compartida por CenterRow y CenterRowHeader, según los datos visibles. Con todo
 * visible es la clase fija de siempre; si no, se arma con variables CSS (Tailwind no genera clases dinámicas).
 */
function listColumns(show: (key: string) => boolean) {
  if (['director', 'lines', 'founded', 'city', 'status'].every(show)) return { className: COLS };
  const sizes = (xl: boolean) =>
    [
      '6.5rem',
      'minmax(0,1fr)',
      show('director') && (xl ? '14rem' : '13rem'),
      show('lines') && '5rem',
      show('founded') && '5rem',
      show('city') && (xl ? '9rem' : '8rem'),
      xl && show('status') && '7rem',
      '1.5rem',
    ]
      .filter(Boolean)
      .join(' ');
  return {
    className: COLS_VAR,
    style: { '--cols-lg': sizes(false), '--cols-xl': sizes(true) } as CSSProperties,
  };
}

/** Fila de la vista en lista: misma anatomía que GroupRow; toda la fila enlaza a la ficha. */
export function CenterRow({ center: c }: { center: Center }) {
  const { t } = useTranslation('centers');
  const show = useShown('centers.list');
  const cols = listColumns(show);
  return (
    <li
      style={cols.style}
      className={`group relative grid grid-cols-[6.5rem_1fr_auto] items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-cream-alt/60 lg:px-5 ${cols.className}`}
    >
      {c.logoUrl ? (
        <img
          src={withBaseUrl(c.logoUrl)}
          alt={t('detail.logoAlt', { name: c.acronym ?? c.name })}
          title={c.acronym ?? c.code}
          loading="lazy"
          className="h-12 w-full rounded-xl border border-border-subtle bg-white object-contain p-1"
        />
      ) : (
        <span
          className="flex h-12 items-center justify-center truncate rounded-xl bg-surface-dark-forest px-2 text-label-md font-bold text-secondary-fixed"
          title={c.acronym ?? c.code}
        >
          {c.acronym ?? c.code}
        </span>
      )}

      <div className="min-w-0">
        <h3 className="text-body-md font-semibold text-on-surface group-hover:text-primary">
          <Link
            to={centerPath(c)}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-secondary"
          >
            {c.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-label-sm text-neutral-muted">
          {c.code}
          {/* En móvil y tableta, los datos de las columnas van en esta línea. */}
          <span className="lg:hidden">
            {show('director') && c.director ? ` · ${displayName(c.director.name)}` : ''}
            {show('lines') && ` · ${t('card.linesCount', { count: c.linesCount })}`}
          </span>
        </p>
      </div>

      {show('director') && (
        <p className="hidden truncate text-body-sm text-on-surface-variant lg:block">
          {c.director ? displayName(c.director.name) : '—'}
        </p>
      )}
      {show('lines') && (
        <p className="hidden text-body-sm text-on-surface lg:block">
          <span className="font-semibold">{c.linesCount}</span>
        </p>
      )}
      {show('founded') && (
        <p className="hidden text-body-sm text-on-surface lg:block">{c.foundedYear ?? '—'}</p>
      )}
      {show('city') && (
        <p className="hidden truncate text-body-sm text-on-surface-variant lg:block">
          {c.city ? displayName(c.city) : '—'}
        </p>
      )}
      {show('status') && (
        <p className="hidden xl:block">
          <CenterStatus />
        </p>
      )}
      <Icon name="chevron_right" className="text-[20px] text-neutral-muted group-hover:text-primary" />
    </li>
  );
}

/** Encabezado de columnas (solo escritorio), alineado con la grilla de CenterRow. */
export function CenterRowHeader() {
  const { t } = useTranslation('centers');
  const show = useShown('centers.list');
  const cols = listColumns(show);
  return (
    <div
      aria-hidden="true"
      style={cols.style}
      className={`hidden ${cols.style ? '' : 'grid-cols-[6.5rem_minmax(0,1fr)_13rem_5rem_5rem_8rem_1.5rem] '}gap-4 border-b border-border-subtle px-5 py-3 text-[10px] font-semibold tracking-wider text-neutral-muted uppercase lg:grid ${cols.className}`}
    >
      <span>{t('card.colCode')}</span>
      <span>{t('card.colCenter')}</span>
      {show('director') && <span>{t('card.director')}</span>}
      {show('lines') && <span>{t('card.lines')}</span>}
      {show('founded') && <span>{t('card.founded')}</span>}
      {show('city') && <span>{t('card.city')}</span>}
      {show('status') && <span className="hidden xl:block">{t('card.colStatus')}</span>}
      <span />
    </div>
  );
}
