import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { authorSlug, displayName } from '@/domain/authors/author';
import { hasPublicDetail, isInterinstitutional, type Group } from '@/domain/groups/group';
import { categoryTone } from './category-tone';
import { GroupTypeIcon } from './GroupTypeIcon';
import { Icon } from '@/presentation/components/ui/Icon';
import { useLabels } from '@/presentation/hooks/use-labels';

const showAll = () => true;

/**
 * Plantilla de columnas de la lista según los datos visibles (la comparten la fila y el encabezado).
 * Hasta xl no hay columna «tipo»; con todo visible equivale a la grilla original.
 */
function gridTemplate(show: (key: string) => boolean): CSSProperties {
  const tracks = (withType: boolean) =>
    [
      '3.25rem',
      'minmax(0,1fr)',
      show('leader') && '14rem',
      withType && show('type') && '9.5rem',
      show('lines') && '5rem',
      show('founded') && '5rem',
      show('city') && '9rem',
      '1.5rem',
    ]
      .filter(Boolean)
      .join(' ');
  return { '--group-cols-lg': tracks(false), '--group-cols-xl': tracks(true) } as CSSProperties;
}

const gridClass = 'lg:grid-cols-(--group-cols-lg) xl:grid-cols-(--group-cols-xl)';

/** Fila de la vista en lista: densa y escaneable; toda la fila enlaza al detalle (si es público). */
export function GroupRow({ group, show = showAll }: { group: Group; show?: (key: string) => boolean }) {
  const { t } = useTranslation('groups');
  const labels = useLabels();
  const linked = hasPublicDetail(group);
  return (
    <li
      style={gridTemplate(show)}
      className={`group relative grid grid-cols-[3.25rem_1fr_auto] items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-cream-alt/60 ${gridClass} lg:px-5`}
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-xl text-label-md font-bold ${categoryTone(group.category)}`}
      >
        {group.category ?? '—'}
      </span>

      <div className="min-w-0">
        <h3
          className={`text-body-md font-semibold text-on-surface ${linked ? 'group-hover:text-primary' : ''}`}
        >
          {linked ? (
            <Link
              to={`/grupos/${authorSlug(group)}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-secondary"
            >
              {group.name}
            </Link>
          ) : (
            group.name
          )}
        </h3>
        <p className="mt-0.5 text-label-sm text-neutral-muted">
          {group.code}
          {/* En móvil y tableta, los datos de las columnas van en esta línea. */}
          <span className="lg:hidden">
            {show('leader') && group.leader ? ` · ${displayName(group.leader.name)}` : ''}
            {show('lines') ? ` · ${t('card.linesCount', { count: group.lines.length })}` : ''}
          </span>
          {/* Interinstitucional: hasta escritorio grande va aquí; luego tiene su columna. */}
          {show('type') && isInterinstitutional(group) ? (
            <span className="xl:hidden">{` · ${labels.domain(group.type!)}`}</span>
          ) : null}
        </p>
      </div>

      {show('leader') && (
        <p className="hidden truncate text-body-sm text-on-surface-variant lg:block">
          {group.leader ? displayName(group.leader.name) : '—'}
        </p>
      )}
      {show('type') && (
        <p className="hidden xl:block">
          {group.type ? (
            <GroupTypeIcon group={group} />
          ) : (
            <span className="text-body-sm text-neutral-muted">—</span>
          )}
        </p>
      )}
      {show('lines') && (
        <p className="hidden text-body-sm text-on-surface lg:block">
          <span className="font-semibold">{group.lines.length}</span>
        </p>
      )}
      {show('founded') && (
        <p className="hidden text-body-sm text-on-surface lg:block">{group.foundedYear ?? '—'}</p>
      )}
      {show('city') && (
        <p className="hidden truncate text-body-sm text-on-surface-variant lg:block">
          {group.city ? displayName(group.city) : '—'}
        </p>
      )}
      {linked ? (
        <Icon name="chevron_right" className="text-[20px] text-neutral-muted group-hover:text-primary" />
      ) : (
        <span />
      )}
    </li>
  );
}

/** Encabezado de columnas (solo escritorio), alineado con la grilla de GroupRow. */
export function GroupRowHeader({ show = showAll }: { show?: (key: string) => boolean }) {
  const { t } = useTranslation('groups');
  return (
    <div
      aria-hidden="true"
      style={gridTemplate(show)}
      className={`hidden ${gridClass} gap-4 border-b border-border-subtle px-5 py-3 text-[10px] font-semibold tracking-wider text-neutral-muted uppercase lg:grid`}
    >
      <span>{t('card.colCategory')}</span>
      <span>{t('card.colGroup')}</span>
      {show('leader') && <span>{t('card.leader')}</span>}
      {show('type') && <span className="hidden xl:block">{t('card.colInter')}</span>}
      {show('lines') && <span>{t('card.lines')}</span>}
      {show('founded') && <span>{t('card.founded')}</span>}
      {show('city') && <span>{t('card.city')}</span>}
      <span />
    </div>
  );
}
