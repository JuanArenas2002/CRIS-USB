// Pestaña «Perfil»: indicadores (índice H, publicaciones, citas) y producción por tipología y por año.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TYPOLOGIES, toProducts, type AuthorMetrics, type TypologyId } from '@/domain/authors/author';
import { ProductionByYear } from '@/presentation/components/authors/ProductionByYear';
import { Configurable } from '@/presentation/components/ui/Configurable';
import { Icon } from '@/presentation/components/ui/Icon';
import { TypologyCard } from '@/presentation/components/ui/TypologyCard';
import { useLabels } from '@/presentation/hooks/use-labels';
import { useComponentConfig } from '@/presentation/hooks/use-ui-config';
import { card, eyebrow } from './styles';

type Products = ReturnType<typeof toProducts>;

interface Props {
  metrics: AuthorMetrics | null;
  products: Products;
  citations: number;
  onExploreTypology: (typology: TypologyId) => void;
}

export function ProfileIndicators({ metrics, products, citations, onExploreTypology }: Props) {
  // «Ocultar» quita solo los KPIs; tipologías (author.typologies) y producción por año (author.byYear) tienen su propio id.
  const { visible, items } = useComponentConfig('author.indicators');
  const kpis = visible && ['hIndex', 'publications', 'citations'].some((k) => items.includes(k));
  return (
    <div className="flex flex-col gap-gutter">
      {visible && (!metrics || kpis) && (
        <div className="flex flex-col gap-gutter">
          <div className="flex flex-col gap-gutter">
            {metrics ? (
              <Indicators metrics={metrics} citations={citations} show={(k) => items.includes(k)} />
            ) : (
              <NoIndicators />
            )}
          </div>
        </div>
      )}
      {metrics ? (
        <ProductionBreakdown products={products} onExploreTypology={onExploreTypology} />
      ) : null}
    </div>
  );
}

const KPI_COLS = ['sm:grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-3'];

function Indicators({
  metrics,
  citations,
  show,
}: {
  metrics: AuthorMetrics;
  citations: number;
  show: (key: string) => boolean;
}) {
  const { t } = useTranslation(['authors', 'common']);
  const count = ['hIndex', 'publications', 'citations'].filter(show).length;
  return (
    <>
      <SectionTitle icon="insights">{t('profile.indicatorsTitle')}</SectionTitle>
      <div className={`grid gap-gutter ${KPI_COLS[count - 1]}`}>
        {show('hIndex') && (
          <Kpi label={t('profile.hIndex')} value={metrics.hIndex ?? '—'} icon="show_chart" />
        )}
        {show('publications') && (
          <Kpi
            label={t('profile.indexed')}
            value={metrics.scopusPublications}
            unit={t('profile.articles', { count: metrics.scopusPublications })}
            icon="article"
          />
        )}
        {show('citations') && <Kpi label={t('profile.citations')} value={citations} icon="auto_graph" />}
      </div>
    </>
  );
}

function NoIndicators() {
  const { t } = useTranslation(['authors', 'common']);
  return (
    <div className={`${card} p-6`}>
      <SectionTitle icon="insights">{t('profile.indicatorsShort')}</SectionTitle>
      <p className="mt-2 text-body-md text-neutral-muted">{t('profile.indicatorsNone')}</p>
    </div>
  );
}

const TYPOLOGY_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
};

function ProductionBreakdown({
  products,
  onExploreTypology,
}: {
  products: Products;
  onExploreTypology: (typology: TypologyId) => void;
}) {
  const { t } = useTranslation(['authors', 'common']);
  const { visible, items } = useComponentConfig('author.typologies');
  const cards = TYPOLOGIES.filter((typology) => items.includes(typology.id.toLowerCase()));
  const showTotal = items.includes('total');
  return (
    <>
      {visible && (showTotal || cards.length > 0) && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2 pt-2">
            <div>
              <h2 className="text-headline-sm font-semibold text-primary-container">
                {t('profile.byTypologyTitle')}
              </h2>
              <p className="text-body-sm text-neutral-muted">{t('profile.byTypologyLead')}</p>
            </div>
            {showTotal && (
              <span className="rounded-full bg-primary-container px-3 py-1 text-label-md font-semibold text-on-primary">
                {t('profile.totalProducts', { count: products.length })}
              </span>
            )}
          </div>
          {cards.length > 0 && (
            <div className={`grid gap-gutter ${TYPOLOGY_COLS[cards.length]}`}>
              {cards.map((typology) => (
                <TypologyCard
                  key={typology.id}
                  typology={typology.id}
                  count={products.filter((p) => p.typology === typology.id).length}
                  total={products.length}
                  onExplore={() => onExploreTypology(typology.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
      <Configurable id="author.byYear">
        <ProductionByYear products={products} />
      </Configurable>
    </>
  );
}

function Kpi({
  label,
  value,
  unit,
  icon,
}: {
  label: string;
  value: number | string;
  unit?: string;
  icon: string;
}) {
  const { t } = useTranslation(['authors', 'common']);
  const { number } = useLabels();
  return (
    <div
      className={`${card} relative flex flex-col justify-between overflow-hidden p-4 transition-shadow hover:shadow-md`}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className={eyebrow}>{label}</span>
          <p className="mt-1 flex items-baseline gap-2 text-display-hero-mobile font-bold text-primary-container md:text-display-hero">
            {typeof value === 'number' ? number(value) : value}
            {unit ? <span className="text-body-md font-semibold text-neutral-muted">{unit}</span> : null}
          </p>
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-badge-sage-bg text-primary-container">
          <Icon name={icon} className="text-[26px]" />
        </span>
      </div>
      <p className="mt-2 rounded-lg bg-surface-cream-alt/60 p-2.5 text-label-sm font-medium text-on-surface-variant">
        {t('profile.source')}
      </p>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-headline-sm font-semibold text-primary-container">
      <Icon name={icon} className="text-[22px] text-secondary" /> {children}
    </h2>
  );
}
