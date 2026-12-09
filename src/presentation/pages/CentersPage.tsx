import { useSearchParams } from 'react-router';
import { Trans, useTranslation } from 'react-i18next';
import { displayName } from '@/domain/authors/author';
import { filterCenters, type Center, type CenterFilters } from '@/domain/centers/center';
import { ODS, type OdsId } from '@/domain/ods/ods';
import {
  CenterCard,
  CenterRow,
  CenterRowHeader,
  centerPath,
} from '@/presentation/components/centers/CenterCard';
import { EmptyState, ErrorState, feedbackButtonClass } from '@/presentation/components/feedback/Feedback';
import { ContactCta } from '@/presentation/components/layout/ContactCta';
import { Icon } from '@/presentation/components/ui/Icon';
import { ClearFilters, FilterSelect } from '@/presentation/components/ui/FilterSelect';
import { useCenters } from '@/presentation/hooks/use-centers';
import { useDocumentMetadata } from '@/presentation/hooks/use-document-metadata';
import { useLabels } from '@/presentation/hooks/use-labels';
import { useShown } from '@/presentation/hooks/use-ui-config';
import { ORGANIZATION, absoluteUrl, safeJson } from '@/shared/seo';
import { Trajectory } from '@/presentation/components/ui/Trajectory';

// Mismo estándar visual que GroupsPage: héroe oscuro, buscador flotante, lista/tarjetas y contacto.
const fieldClass =
  'h-11 rounded-xl bg-canvas-cream text-on-surface transition-all focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary focus:outline-none';

const STAT_COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

/** campus presentes en el catálogo (por código DANE). */
const campusesOf = (centers: Center[]) => [
  ...new Map(
    centers.filter((c) => c.daneCode && c.city).map((c) => [c.daneCode!, displayName(c.city!)]),
  ).entries(),
];

export function CentersPage() {
  const { data, isError, error, refetch } = useCenters();
  const { t } = useTranslation(['centers', 'common', 'groups']);
  const labels = useLabels();
  const show = useShown('centers.hero');
  const [params, setParams] = useSearchParams();
  const filters: CenterFilters = {
    search: params.get('q') ?? '',
    campus: params.get('sede'),
    ods: Number(params.get('ods')) || null,
  };
  const view: 'lista' | 'tarjetas' = params.get('vista') === 'tarjetas' ? 'tarjetas' : 'lista';

  const setParam = (k: string, v: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (v) next.set(k, v);
        else next.delete(k);
        return next;
      },
      { replace: true },
    );

  // Conserva la vista elegida (lista/tarjetas): no es un filtro.
  const clearFilters = () => setParams(view === 'tarjetas' ? { vista: 'tarjetas' } : {}, { replace: true });

  useDocumentMetadata({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/centros',
    noindex: params.size > 0,
  });

  const centers = data ?? [];
  const visible = filterCenters(centers, filters);
  const campuses = campusesOf(centers);
  const odsInUse = ODS.filter((o) => centers.some((c) => c.ods.includes(o.id)));

  const downloadCsv = () => {
    const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'code',
      'acronym',
      'name',
      'city',
      'dane',
      'created',
      'director',
      'lines',
      'ods',
    ] as const;
    const rows = visible.map((c) => [
      c.code,
      c.acronym,
      c.name,
      c.city ? displayName(c.city) : null,
      c.daneCode,
      c.createdAt ? labels.date(c.createdAt) : null,
      c.director ? displayName(c.director.name) : null,
      c.linesCount,
      c.ods.join(', '),
    ]);
    // ";" y BOM: así lo abre bien Excel con la configuración regional de Colombia.
    const csv =
      '﻿' +
      [header.map((h) => cell(t(`csv.${h}`))), ...rows.map((r) => r.map(cell))]
        .map((r) => r.join(';'))
        .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: t('csv.file') }).click();
    URL.revokeObjectURL(url);
  };

  const jsonLd = data && {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t('metaTitle'),
    url: absoluteUrl('/centros'),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: centers.length,
      itemListElement: centers.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'ResearchOrganization',
          name: c.name,
          ...(c.acronym ? { alternateName: c.acronym } : {}),
          identifier: c.code,
          url: absoluteUrl(centerPath(c)),
          parentOrganization: ORGANIZATION,
        },
      })),
    },
  };

  const stats = [
    {
      key: 'active',
      label: t('statActive'),
      value: data && centers.length,
      accent: 'text-surface-container-lowest',
    },
    {
      key: 'campuses',
      label: t('statCampuses'),
      value: data && campuses.length,
      accent: 'text-primary-fixed-dim',
    },
    {
      key: 'lines',
      label: t('statLines'),
      value: data && centers.reduce((n, c) => n + c.linesCount, 0),
      accent: 'text-secondary-fixed',
    },
    {
      key: 'ods',
      label: t('statOds'),
      value: data && odsInUse.length,
      accent: 'text-tertiary-fixed',
    },
  ].filter((s) => show(s.key));

  return (
    <>
      {jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jsonLd) }} />
      ) : null}

      <section
        aria-labelledby="centers-title"
        className="relative w-full overflow-hidden bg-surface-dark-forest pt-10 pb-16 text-on-primary"
      >
        <Trajectory variant="connection" />
        <div className="relative container-page flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 text-label-sm tracking-wide text-primary-fixed">
              <span className="h-2 w-2 rounded-full bg-secondary-fixed" /> {t('common:heroBadge')}
            </p>
            <span className="text-label-sm text-primary-fixed-dim">{t('crumb')}</span>
          </div>
          <div className="flex max-w-3xl flex-col gap-2">
            <h1
              id="centers-title"
              className="text-display-hero-mobile font-bold tracking-tight text-surface-container-lowest md:text-display-hero"
            >
              <Trans t={t} i18nKey="title" components={{ hl: <span className="text-secondary-fixed" /> }} />
            </h1>
            <p className="text-body-lg text-primary-fixed-dim">{t('lead')}</p>
          </div>
          {stats.length > 0 && (
            <dl
              className={`grid grid-cols-2 gap-4 border-t border-primary-container pt-2 ${STAT_COLS[stats.length]}`}
            >
              {stats.map((s) => (
                <div key={s.key} className="flex flex-col-reverse">
                  <dt className="text-label-sm text-primary-fixed-dim">{s.label}</dt>
                  <dd className={`text-stat-metric font-bold ${s.accent}`}>
                    {s.value === undefined ? '—' : labels.number(s.value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <div className="relative z-30 container-page -mt-7">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col items-stretch gap-4 rounded-2xl bg-surface-container-lowest p-4 shadow-xl lg:flex-row lg:items-center"
        >
          <div className="relative flex flex-1 items-center">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3.5 text-[20px] text-on-surface-variant"
            />
            <label htmlFor="center-search" className="sr-only">
              {t('search')}
            </label>
            <input
              id="center-search"
              type="search"
              value={filters.search}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder={t('searchPlaceholder')}
              autoComplete="off"
              className={`${fieldClass} w-full pr-4 pl-10 text-body-sm`}
            />
          </div>
          <FilterSelect
            label={t('filterCampus')}
            value={filters.campus ?? ''}
            onChange={(v) => setParam('sede', v)}
            options={[['', t('allCampuses')], ...campuses]}
          />
          <FilterSelect
            label={t('filterOds')}
            value={filters.ods ? String(filters.ods) : ''}
            onChange={(v) => setParam('ods', v)}
            options={[
              ['', t('allOds')],
              ...odsInUse.map(
                (o) =>
                  [
                    String(o.id),
                    `${t('groups:ods.prefix')} ${o.id} · ${t(`groups:ods.names.goal${o.id as OdsId}.short`)}`,
                  ] as [string, string],
              ),
            ]}
          />
          <ClearFilters
            show={Boolean(filters.search || filters.campus || filters.ods)}
            label={t('common:feedback.resetFilters')}
            onClick={clearFilters}
          />
        </form>
      </div>

      <section aria-labelledby="centers-list-title" className="w-full py-16">
        <div className="container-page">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-3">
                <p className="inline-flex items-center gap-2 text-label-md font-bold tracking-widest text-secondary uppercase">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-secondary" />
                  {t('eyebrow')}
                </p>
                <p
                  aria-live="polite"
                  className="inline-flex items-center gap-2 rounded-full bg-badge-sage-bg px-3 py-1 text-label-md font-semibold text-badge-sage-text"
                >
                  <Icon name="domain" className="text-[16px]" />
                  {data ? t('count', { count: visible.length }) : t('loadingCenters')}
                </p>
              </div>
              <h2
                id="centers-list-title"
                className="mt-1 text-headline-lg-mobile font-bold tracking-tight text-primary md:text-headline-lg"
              >
                {t('listTitle')}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={downloadCsv}
                disabled={!visible.length}
                className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-3 py-1.5 text-label-md font-semibold text-primary ring-1 ring-border-subtle transition-colors hover:bg-surface-cream-alt disabled:opacity-50"
              >
                <Icon name="download" className="text-[18px] text-secondary" /> {t('downloadCsv')}
              </button>
              <div
                role="group"
                aria-label={t('viewLabel')}
                className="inline-flex rounded-lg bg-surface-container-lowest p-1 ring-1 ring-border-subtle"
              >
                {(
                  [
                    { id: 'lista', label: t('viewList'), icon: 'view_list' },
                    { id: 'tarjetas', label: t('viewCards'), icon: 'grid_view' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={view === v.id}
                    onClick={() => setParam('vista', v.id === 'lista' ? '' : v.id)}
                    aria-label={v.label}
                    title={v.label}
                    className={`inline-flex items-center rounded-md p-1.5 text-label-md font-semibold transition-colors ${
                      view === v.id
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    <Icon name={v.icon} className="text-[20px]" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {data ? (
            visible.length ? (
              view === 'lista' ? (
                <div className="overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm ring-1 ring-border-subtle">
                  <CenterRowHeader />
                  <ul className="divide-y divide-border-subtle">
                    {visible.map((c) => (
                      <CenterRow key={c.id} center={c} />
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[2200px]:grid-cols-6">
                  {visible.map((c) => (
                    <CenterCard key={c.id} center={c} />
                  ))}
                </div>
              )
            ) : (
              <EmptyState
                title={t('emptyTitle')}
                action={
                  <button type="button" onClick={clearFilters} className={feedbackButtonClass}>
                    {t('common:feedback.resetFilters')}
                  </button>
                }
              >
                {t('emptyBody')}
              </EmptyState>
            )
          ) : isError ? (
            <ErrorState error={error} onRetry={() => refetch()} />
          ) : (
            <div
              aria-busy="true"
              aria-label={t('loading')}
              className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="h-[440px] animate-pulse rounded-[24px] bg-surface-container-lowest motion-reduce:animate-none"
                />
              ))}
            </div>
          )}
        </div>
      </section>
      <ContactCta />
    </>
  );
}
