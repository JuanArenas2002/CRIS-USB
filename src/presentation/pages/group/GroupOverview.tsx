// Pestaña «Perfil» del grupo: datos institucionales, líneas y ODS, indicadores, trayectoria y producción por tipología.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TYPOLOGIES, displayName, type Product, type TypologyId } from '@/domain/authors/author';
import type { GroupDetail, GroupMember } from '@/domain/groups/group';
import { CategoryTimeline } from '@/presentation/components/groups/CategoryTimeline';
import { GroupCenters } from '@/presentation/components/groups/GroupCenters';
import { OdsLinked } from '@/presentation/components/groups/OdsIcons';
import { categoryTone } from '@/presentation/components/groups/category-tone';
import { Configurable } from '@/presentation/components/ui/Configurable';
import { Icon } from '@/presentation/components/ui/Icon';
import { Field, InfoColumn, SectionHead } from '@/presentation/components/ui/InfoBlocks';
import { TypologyCard } from '@/presentation/components/ui/TypologyCard';
import { useLabels } from '@/presentation/hooks/use-labels';
import { useShown } from '@/presentation/hooks/use-ui-config';
import { yearsSince } from '@/shared/years';
import { campusLabel, countArticles, foundedYearLabel } from './group-model';
import { ResearchLines } from './ResearchLines';
import { card } from './styles';

interface Props {
  group: GroupDetail;
  members: GroupMember[] | undefined;
  products: Product[];
  productionReady: boolean;
  /** «N de M integrantes con perfil publicado», o «Cargando…». */
  productionHint: string;
  onExploreTypology: (typology: TypologyId) => void;
}

export function GroupOverview({
  group,
  members,
  products,
  productionReady,
  productionHint,
  onExploreTypology,
}: Props) {
  const years = yearsSince(group.foundedYear);
  return (
    <div className="flex flex-col gap-5">
      <Configurable id="group.institutional">
        <Institutional group={group} years={years} />
      </Configurable>
      <LinesAndOds group={group} />
      <Configurable id="group.indicators">
        <Indicators
          group={group}
          members={members}
          years={years}
          articles={countArticles(products)}
          total={products.length}
          productionReady={productionReady}
          productionHint={productionHint}
        />
      </Configurable>
      <Configurable id="group.timeline">
        <HistorySection group={group} />
      </Configurable>
      <Configurable id="group.typologies">
        <TypologySection
          products={products}
          productionReady={productionReady}
          onExploreTypology={onExploreTypology}
        />
      </Configurable>
    </div>
  );
}

const INSTITUTIONAL_COLS: Record<number, string> = {
  1: 'md:grid-cols-1 lg:grid-cols-1',
  2: 'md:grid-cols-2 lg:grid-cols-2',
  3: 'md:grid-cols-2 lg:grid-cols-3',
};

function Institutional({ group, years }: { group: GroupDetail; years: number | null }) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  const labels = useLabels();
  const show = useShown('group.institutional');
  const lastConv = group.categoryHistory[group.categoryHistory.length - 1];
  const leader = group.leader;
  const showCenters = show('centers') && Boolean(group.centerIds?.length);
  const identification = show('code') || show('founded') || show('status');
  const classification = show('currentClass') || show('convocation') || show('type');
  const structure = show('endorser') || show('campus') || show('leader') || showCenters;
  const columns = [identification, classification, structure].filter(Boolean).length;
  if (!columns) return null;
  return (
    <section className={`${card} p-5 md:p-6`}>
      <SectionHead icon="corporate_fare">{t('detail.institutional')}</SectionHead>
      <div className={`grid grid-cols-1 gap-5 ${INSTITUTIONAL_COLS[columns]} lg:gap-6`}>
        {identification && (
          <InfoColumn icon="badge" title={t('detail.identification')}>
            {(show('code') || show('founded')) && (
              <div
                className={`grid ${show('code') && show('founded') ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}
              >
                {show('code') && (
                  <Field label={t('detail.code')}>
                    <span className="font-mono text-primary">{group.code}</span>
                  </Field>
                )}
                {show('founded') && (
                  <Field label={t('detail.foundedYear')}>
                    {foundedYearLabel(t, group.foundedYear, years)}
                  </Field>
                )}
              </div>
            )}
            {show('status') && (
              <Field label={t('detail.status')}>
                <span className="inline-flex items-center gap-1.5 text-secondary">
                  <span className="h-2 w-2 rounded-full bg-secondary" /> {t('detail.active')}
                </span>
              </Field>
            )}
          </InfoColumn>
        )}
        {classification && (
          <InfoColumn icon="school" title={t('detail.classification')}>
            {show('currentClass') && (
              <Field label={t('detail.currentClass')}>
                <span
                  className={`inline-flex min-w-10 justify-center rounded-lg px-2.5 py-0.5 text-headline-sm font-bold ${categoryTone(group.category)}`}
                >
                  {group.category ? labels.domain(group.category) : '—'}
                </span>
              </Field>
            )}
            {show('convocation') && (
              <Field label={t('detail.convocation')}>
                {lastConv ? labels.convocation(lastConv.convocation) : '—'}
              </Field>
            )}
            {show('type') && (
              <Field label={t('detail.type')}>{group.type ? labels.domain(group.type) : '—'}</Field>
            )}
          </InfoColumn>
        )}
        {structure && (
          <InfoColumn icon="account_balance" title={t('detail.structure')}>
            {show('endorser') && <Field label={t('detail.endorser')}>Universidad Simón Bolívar</Field>}
            {show('campus') && (
              <Field label={t('detail.campus')}>{campusLabel(group.city, group.department)}</Field>
            )}
            {show('leader') && (
              <Field label={t('detail.groupLeader')}>{leader ? displayName(leader.name) : '—'}</Field>
            )}
            {showCenters ? (
              <Field label={t('centers')}>
                <GroupCenters ids={group.centerIds} />
              </Field>
            ) : null}
          </InfoColumn>
        )}
      </div>
    </section>
  );
}

/** Líneas de investigación + ODS vinculados (bloque 3 de la plantilla). */
function LinesAndOds({ group }: { group: GroupDetail }) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  return (
    <section
      className={`${card} flex flex-col items-stretch gap-6 p-5 md:p-6 lg:flex-row`}
      aria-label={t('detail.linesAndOds')}
    >
      <ResearchLines lines={group.lines} />
      <Configurable id="group.ods">
        <div className="flex shrink-0 flex-col lg:w-[22rem] xl:w-[26rem]">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2.5 text-headline-sm font-bold tracking-tight text-primary">
              <Icon name="public" className="text-[24px] text-secondary" /> {t('detail.odsLinked')}
            </h3>
            <span className="rounded-full bg-surface-cream-alt px-3 py-1 text-[12px] font-medium text-on-surface-variant">
              {t('detail.agenda')}
            </span>
          </div>
          <OdsLinked ods={group.ods} />
        </div>
      </Configurable>
    </section>
  );
}

const INDICATOR_COLS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

interface IndicatorsProps {
  group: GroupDetail;
  members: GroupMember[] | undefined;
  years: number | null;
  articles: number;
  total: number;
  productionReady: boolean;
  productionHint: string;
}

function Indicators({
  group,
  members,
  years,
  articles,
  total,
  productionReady,
  productionHint,
}: IndicatorsProps) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  const show = useShown('group.indicators');
  const history = group.categoryHistory;
  const count = ['members', 'trajectory', 'publications', 'total'].filter(show).length;
  if (!count) return null;
  return (
    <section
      className={`grid grid-cols-2 gap-gutter ${INDICATOR_COLS[count]}`}
      aria-label={t('detail.indicators')}
    >
      {show('members') && (
        <Kpi
          label={t('detail.kpiMembers')}
          icon="groups"
          value={members?.length ?? '—'}
          caption={t('detail.kpiMembersCaption')}
          hint={
            members
              ? t('detail.kpiMembersHint', { count: members.filter((m) => m.category).length })
              : t('common:loading')
          }
        />
      )}
      {show('trajectory') && (
        <Kpi
          label={t('detail.kpiTrajectory')}
          icon="military_tech"
          value={years ?? '—'}
          caption={t('detail.kpiYearsCaption')}
          hint={
            group.foundedYear
              ? t('detail.kpiFounded', { year: group.foundedYear, count: history.length })
              : t('detail.kpiConvocations', { count: history.length })
          }
        />
      )}
      {show('publications') && (
        <Kpi
          label={t('detail.kpiPublications')}
          icon="article"
          value={productionReady ? articles : '—'}
          caption={t('detail.kpiArticlesCaption')}
          hint={t('detail.kpiScopus')}
        />
      )}
      {show('total') && (
        <Kpi
          label={t('detail.kpiTotal')}
          icon="workspace_premium"
          value={productionReady ? total : '—'}
          caption={t('detail.kpiTotalCaption')}
          hint={productionHint}
          accent
        />
      )}
    </section>
  );
}

function HistorySection({ group }: { group: GroupDetail }) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  return (
    <section className={`${card} flex flex-col gap-4 p-5 md:p-6`}>
      <div>
        <h2 className="text-headline-md font-semibold text-primary">{t('detail.historyTitle')}</h2>
        <p className="text-body-sm text-on-surface-variant">{t('detail.historyLead')}</p>
      </div>
      <CategoryTimeline history={group.categoryHistory} />
    </section>
  );
}

const TYPOLOGY_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
};

function TypologySection({
  products,
  productionReady,
  onExploreTypology,
}: {
  products: Product[];
  productionReady: boolean;
  onExploreTypology: (typology: TypologyId) => void;
}) {
  const { t } = useTranslation(['groups', 'common', 'authors']);
  const show = useShown('group.typologies');
  const cards = TYPOLOGIES.filter((typology) => show(typology.id.toLowerCase()));
  if (!cards.length) return null;
  return (
    <section className={`${card} flex flex-col gap-4 p-5 md:p-6`}>
      <div>
        <h2 className="text-headline-md font-semibold text-primary">{t('detail.typologyTitle')}</h2>
        <p className="text-body-sm text-on-surface-variant">{t('detail.typologyLead')}</p>
      </div>
      <div className={`grid gap-4 ${TYPOLOGY_COLS[cards.length]}`}>
        {cards.map((typology) => (
          <TypologyCard
            key={typology.id}
            typology={typology.id}
            count={products.filter((p) => p.typology === typology.id).length}
            total={products.length}
            loading={!productionReady}
            onExplore={() => onExploreTypology(typology.id)}
          />
        ))}
      </div>
    </section>
  );
}

function Kpi({
  label,
  icon,
  value,
  caption,
  hint,
  accent = false,
}: {
  label: string;
  icon: string;
  value: ReactNode;
  caption: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className={`${card} flex flex-col justify-between p-4 transition-all hover:-translate-y-1`}>
      <div className="flex items-center justify-between">
        <span className="text-label-sm tracking-wider text-neutral-muted uppercase">{label}</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            accent ? 'bg-badge-sage-bg text-secondary' : 'bg-surface-cream-alt text-primary'
          }`}
        >
          <Icon name={icon} className="text-[18px]" />
        </span>
      </div>
      <div className="mt-3">
        <span className={`text-stat-metric font-bold ${accent ? 'text-secondary' : 'text-primary'}`}>
          {value}
        </span>
        <span className="block text-body-sm font-medium text-on-surface">{caption}</span>
        <span className="mt-0.5 block text-[12px] text-neutral-muted">{hint}</span>
      </div>
    </div>
  );
}
