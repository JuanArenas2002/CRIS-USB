import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { publicationUrl, type ListedPublication } from '@/domain/publications/publication';
import { useLabels } from '@/presentation/hooks/use-labels';
import { activeLocale } from '@/i18n';
import { Icon } from '@/presentation/components/ui/Icon';
import { languageName } from './products-model';

export type Col =
  | 'rank'
  | 'score'
  | 'title'
  | 'year'
  | 'type'
  | 'journal'
  | 'citations'
  | 'language'
  | 'openAccess'
  | 'international'
  | 'correspondence'
  | 'link';

type Align = 'left' | 'center' | 'right';

/** Alineación solo en pantalla ancha: en tarjeta (móvil) cada valor va a la derecha de su etiqueta. */
const ALIGN: Record<Align, string> = { left: '', center: 'xl:text-center', right: 'xl:text-right' };

/**
 * Ancho de cada columna en pantalla ancha (suman 100 %): la tabla usa todo el ancho y el texto se parte en
 * varias líneas, así nunca hay desplazamiento lateral. Por debajo de `xl` cada fila es una tarjeta.
 */
const COLUMNS: readonly { key: Col; width: number; align: Align }[] = [
  { key: 'rank', width: 6, align: 'center' },
  { key: 'score', width: 6, align: 'center' },
  { key: 'title', width: 25, align: 'left' },
  { key: 'year', width: 5, align: 'center' },
  { key: 'type', width: 9, align: 'left' },
  { key: 'journal', width: 14, align: 'left' },
  { key: 'citations', width: 5, align: 'center' },
  { key: 'language', width: 6, align: 'left' },
  { key: 'openAccess', width: 6, align: 'center' },
  { key: 'international', width: 8, align: 'center' },
  { key: 'correspondence', width: 9, align: 'center' },
  { key: 'link', width: 6, align: 'center' },
];
const ALIGN_OF = Object.fromEntries(COLUMNS.map((c) => [c.key, c.align])) as Record<Col, Align>;

// Celda: texto que se parte donde haga falta. En tarjeta: «etiqueta … valor» (la etiqueta sale de data-label).
const cell =
  'px-3 py-3.5 align-middle [overflow-wrap:anywhere] before:block before:shrink-0 before:text-left before:font-semibold before:text-on-surface-variant before:content-[attr(data-label)] xl:before:hidden max-xl:flex max-xl:items-baseline max-xl:justify-between max-xl:gap-4 max-xl:px-0 max-xl:py-1.5 max-xl:text-right';

/** Lo mínimo de una publicación; el resto solo hace falta si se muestra su columna. */
type Row = Pick<ListedPublication, 'eid' | 'title' | 'doi' | 'year' | 'type' | 'journal' | 'citations'> &
  Partial<
    Pick<
      ListedPublication,
      'position' | 'rank' | 'score' | 'language' | 'openAccess' | 'international' | 'correspondence'
    >
  >;

/**
 * Tabla de publicaciones en pantalla ancha y tarjetas en pantallas estrechas; nunca se desplaza de lado.
 * `columns` elige las columnas (por defecto todas); sus anchos se reparten hasta sumar 100 %.
 */
export function PublicationsTable({
  items,
  columns: only,
  caption,
}: {
  items: Row[];
  columns?: readonly Col[];
  caption?: string;
}) {
  const { t } = useTranslation(['publications', 'common']);
  const labels = useLabels();
  // Con `columns` se respeta ese orden (ignora claves desconocidas); sin él, todas en el orden original.
  const columns = only ? only.flatMap((k) => COLUMNS.filter((c) => c.key === k).slice(0, 1)) : COLUMNS;
  const total = columns.reduce((n, c) => n + c.width, 0);
  const score = new Intl.NumberFormat(activeLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const yesNo = (v: boolean | undefined) =>
    v ? (
      <span className="font-semibold text-badge-sage-text">{t('table.yes')}</span>
    ) : (
      <span className="text-neutral-muted">{t('table.no')}</span>
    );
  const cells: Record<Col, (p: Row) => ReactNode> = {
    rank: (p) => (
      <span className="inline-flex flex-col items-center leading-tight max-xl:items-end">
        <span className="text-body-md font-bold text-primary">
          <span className="sr-only">{t('item.rank', { rank: p.position })}</span>
          <span aria-hidden="true">#{p.position}</span>
        </span>
        {/* Con filtros, el puesto es dentro del resultado: se muestra también el general. */}
        {p.position !== p.rank ? (
          <span className="text-label-sm text-neutral-muted">{t('item.general', { rank: p.rank })}</span>
        ) : null}
      </span>
    ),
    score: (p) => (
      <span className="inline-flex min-w-12 justify-center rounded-md bg-badge-sage-bg px-2 py-0.5 font-bold text-badge-sage-text tabular-nums">
        {p.score === undefined ? '—' : score.format(p.score)}
      </span>
    ),
    title: (p) => (
      <a
        href={publicationUrl(p)}
        target="_blank"
        rel="noopener"
        className="font-semibold text-primary-container hover:text-primary hover:underline"
      >
        {p.title}
        <span className="sr-only"> {t('common:newTab')}</span>
      </a>
    ),
    year: (p) => p.year ?? '—',
    type: (p) => (p.type ? labels.domain(p.type) : '—'),
    journal: (p) => p.journal ?? '—',
    citations: (p) => labels.number(p.citations),
    language: (p) => (p.language ? languageName(p.language, activeLocale()) : '—'),
    openAccess: (p) => yesNo(p.openAccess),
    international: (p) => yesNo(p.international),
    correspondence: (p) => yesNo(p.correspondence),
    link: (p) =>
      p.doi ? (
        <a
          href={`https://doi.org/${p.doi}`}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1 text-primary-container hover:text-primary hover:underline"
        >
          {t('table.view')}
          <Icon name="open_in_new" className="text-[14px]" />
          <span className="sr-only"> {t('common:newTab')}</span>
        </a>
      ) : (
        '—'
      ),
  };
  const label = (c: Col) => (c === 'type' ? t('type') : t(`table.${c}`));
  const td = (c: Col, extra = '') => ({
    role: 'cell' as const,
    'data-label': label(c),
    className: `${cell} ${ALIGN[ALIGN_OF[c]]} ${extra}`,
  });
  return (
    <table
      role="table"
      className="w-full border-collapse text-left text-body-sm max-xl:block xl:table-fixed xl:text-label-md"
    >
      <caption className="sr-only">{caption ?? t('table.caption')}</caption>
      <colgroup>
        {columns.map((c) => (
          <col key={c.key} style={{ width: `${(c.width / total) * 100}%` }} />
        ))}
      </colgroup>
      <thead role="rowgroup" className="max-xl:sr-only">
        <tr
          role="row"
          className="bg-surface-cream-alt text-label-sm leading-tight text-on-surface-variant border-b border-border-subtle"
        >
          {columns.map((c) => (
            <th
              key={c.key}
              role="columnheader"
              scope="col"
              className={`px-3 py-3.5 align-middle font-semibold [overflow-wrap:anywhere] ${ALIGN[c.align]}`}
            >
              {label(c.key)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody
        role="rowgroup"
        className="divide-y divide-surface-cream-alt max-xl:flex max-xl:flex-col max-xl:gap-3 max-xl:divide-y-0"
      >
        {items.map((p) => (
          <tr
            key={p.eid}
            role="row"
            className="transition-colors hover:bg-surface-cream-alt/40 max-xl:block max-xl:rounded-xl max-xl:bg-surface-container-lowest max-xl:p-4 max-xl:shadow-sm max-xl:ring-1 max-xl:ring-border-subtle"
          >
            {columns.map((c) => (
              <td key={c.key} {...td(c.key, c.key === 'year' || c.key === 'citations' ? 'tabular-nums' : '')}>
                {cells[c.key](p)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
