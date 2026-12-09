import { Trans, useTranslation } from 'react-i18next';
import { useLabels } from '@/presentation/hooks/use-labels';
import { useShown } from '@/presentation/hooks/use-ui-config';
import type { AuthorStats } from '@/domain/authors/author';
import { Trajectory } from '@/presentation/components/ui/Trajectory';

/** Columnas desde sm según los datos visibles (clases estáticas para Tailwind). */
const SM_COLS = ['sm:grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-3', 'sm:grid-cols-4'];

interface Props {
  stats?: AuthorStats;
}

function Stat({ value, label, accent }: { value?: number | string; label: string; accent: string }) {
  const { number } = useLabels();
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-label-sm text-primary-fixed-dim">{label}</dt>
      <dd className={`text-stat-metric font-bold ${accent}`}>
        {value === undefined ? '—' : typeof value === 'number' ? number(value) : value}
      </dd>
    </div>
  );
}

export function DirectoryHero({ stats }: Props) {
  const { t } = useTranslation(['authors', 'common']);
  const by = stats?.byCategory;
  const show = useShown('authors.hero');
  const visible = ['total', 'seniorEmeritus', 'associate', 'junior'].filter(show).length;
  return (
    <section
      aria-labelledby="hero-title"
      className="relative w-full overflow-hidden bg-surface-dark-forest pt-10 pb-16 text-on-primary"
    >
      <Trajectory variant="exploration" />
      <div className="relative container-page flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 text-label-sm tracking-wide text-primary-fixed">
            <span className="h-2 w-2 animate-pulse rounded-full bg-secondary-fixed motion-reduce:animate-none" />
            {t('common:heroBadge')}
          </p>
          <span className="text-label-sm text-primary-fixed-dim">{t('hero.portal')}</span>
        </div>
        <div className="flex max-w-3xl flex-col gap-2">
          <h1
            id="hero-title"
            className="text-display-hero-mobile font-bold tracking-tight text-surface-container-lowest md:text-display-hero"
          >
            <Trans
              t={t}
              i18nKey="hero.title"
              components={{ hl: <span className="text-secondary-fixed" /> }}
            />
          </h1>
          <p className="text-body-lg text-primary-fixed-dim">{t('hero.lead')}</p>
        </div>
        {visible > 0 && (
          <dl
            className={`grid grid-cols-2 gap-4 border-t border-primary-container pt-2 ${SM_COLS[visible - 1]}`}
          >
            {show('total') && (
              <Stat value={stats?.total} label={t('hero.active')} accent="text-surface-container-lowest" />
            )}
            {show('seniorEmeritus') && (
              <Stat
                value={by && by.senior + by.emerito}
                label={t('hero.seniorEmeritus')}
                accent="text-secondary-fixed"
              />
            )}
            {show('associate') && (
              <Stat value={by?.asociado} label={t('hero.associate')} accent="text-surface-container-lowest" />
            )}
            {show('junior') && (
              <Stat value={by?.junior} label={t('hero.junior')} accent="text-tertiary-fixed" />
            )}
          </dl>
        )}
      </div>
    </section>
  );
}
