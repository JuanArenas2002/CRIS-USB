import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { authorSlug, displayName } from '@/domain/authors/author';
import { hasPublicDetail, type Group } from '@/domain/groups/group';
import { categoryTone } from './category-tone';
import { GroupCenters } from './GroupCenters';
import { GroupTypeIcon } from './GroupTypeIcon';
import { Icon } from '@/presentation/components/ui/Icon';
import { useShown } from '@/presentation/hooks/use-ui-config';

const METRIC_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

/**
 * Tarjeta resumida: lo esencial para elegir un grupo; el detalle vive en /grupos/:slug.
 * Los interinstitucionales no tienen ficha pública: la tarjeta no enlaza.
 */
export function GroupCard({ group }: { group: Group }) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  const show = useShown('groups.cards');
  const linked = hasPublicDetail(group);
  const metrics = [
    { key: 'lines', icon: 'link', label: t('card.lines'), value: group.lines.length || '—' },
    { key: 'founded', icon: 'event', label: t('card.founded'), value: group.foundedYear ?? '—' },
    {
      key: 'city',
      icon: 'location_on',
      label: t('card.city'),
      value: group.city ? displayName(group.city) : '—',
    },
  ].filter((m) => show(m.key));

  return (
    <article className="group relative flex flex-col justify-between rounded-[24px] bg-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(21,71,52,0.06),0_2px_6px_-1px_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_-4px_rgba(21,71,52,0.12)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex flex-col">
        <div className="relative overflow-hidden rounded-[20px] bg-surface-dark-forest p-5 text-on-primary">
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-label-sm tracking-wider text-primary-fixed-dim uppercase">
                {t('authors:mincienciasCategory')}
              </span>
              <span
                className={`mt-2 self-start rounded-xl px-3 py-1.5 text-[40px] leading-none font-bold tracking-tight ring-1 ring-white/25 ${categoryTone(group.category)}`}
              >
                {group.category ?? '—'}
              </span>
            </div>
            <Icon name="workspace_premium" className="text-[40px] text-tertiary-fixed/80" />
          </div>
          <div className="relative mt-4 flex items-center justify-between gap-2">
            <p className="inline-flex rounded-full bg-primary-container/90 px-3 py-1 text-label-sm font-semibold tracking-wide">
              {group.code}
            </p>
            {show('type') && <GroupTypeIcon group={group} />}
          </div>
        </div>

        <div className="pt-4 pb-2">
          <h3 className="text-headline-sm font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary">
            {/* El enlace del título cubre toda la tarjeta. */}
            {linked ? (
              <Link
                to={`/grupos/${authorSlug(group)}`}
                className="after:absolute after:inset-0 after:rounded-[24px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-secondary"
              >
                {group.name}
              </Link>
            ) : (
              group.name
            )}
          </h3>
          {show('leader') && group.leader ? (
            <p className="mt-2 flex items-center gap-1.5 text-body-sm text-neutral-muted">
              <Icon name="person" className="text-[18px] text-primary" />
              <span>
                {t('card.leader')}:{' '}
                <span className="font-semibold text-on-surface">{displayName(group.leader.name)}</span>
              </span>
            </p>
          ) : null}
          {show('centers') && <GroupCenters ids={group.centerIds} className="mt-3" />}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {metrics.length ? (
          <dl className={`grid ${METRIC_COLS[metrics.length]} gap-2 rounded-[14px] bg-metric-bg p-3`}>
            {metrics.map((m, i) => (
              <div
                key={m.label}
                className={`flex min-w-0 flex-col ${i ? 'border-l border-surface-container pl-3' : ''}`}
              >
                <dt className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-neutral-muted uppercase">
                  <Icon name={m.icon} className="text-[14px] text-secondary" /> {m.label}
                </dt>
                <dd className="mt-0.5 text-[15px] leading-tight font-bold text-on-surface">{m.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {linked ? (
          <span
            aria-hidden="true"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-label-md font-semibold text-surface-container-lowest transition-colors group-hover:bg-secondary"
          >
            {t('card.viewGroup')} <Icon name="arrow_forward" className="text-[16px]" />
          </span>
        ) : null}
      </div>
    </article>
  );
}
