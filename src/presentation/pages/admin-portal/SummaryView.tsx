import { Link } from 'react-router';
import { FINDINGS, SOURCES, catalogStats, type Finding } from '@/domain/ui-config/catalog';
import { diffConfig } from '@/domain/ui-config/ui-config';
import { Badge, Card, Loading, PageHeader, fmtDate } from '../news-admin/ui';
import {
  FINDING_LABEL,
  HEALTH_LABEL,
  HEALTH_TONE,
  PORTAL_ROOT,
  groupBySource,
  portalErrorText,
  usePortalConfig,
  useSources,
} from './portal-queries';

const STAT_LABELS: [keyof ReturnType<typeof catalogStats>, string][] = [
  ['sources', 'Fuentes'],
  ['endpoints', 'Endpoints'],
  ['views', 'Vistas'],
  ['components', 'Componentes'],
  ['properties', 'Propiedades JSON rastreadas'],
  ['configurable', 'Configurables'],
  ['staticComponents', 'Estáticos'],
];

const Err = ({ error }: { error: unknown }) => (
  <p className="text-body-md text-error" role="alert">
    {portalErrorText(error)}
  </p>
);

/** Resumen del portal: catálogo, estado de publicación, salud de las fuentes y hallazgos de la auditoría del código. */
export function SummaryView() {
  const stats = catalogStats();
  const config = usePortalConfig();
  const sources = useSources();
  const grouped = groupBySource(sources.data?.sources);
  const errors = Object.entries(sources.data?.sources ?? {})
    .filter(([, s]) => s.lastError)
    .sort(([, a], [, b]) => Date.parse(b.lastErrorAt ?? '') - Date.parse(a.lastErrorAt ?? ''));
  const findings = (Object.keys(FINDING_LABEL) as Finding['kind'][])
    .map((kind) => [kind, FINDINGS.filter((f) => f.kind === kind)] as const)
    .filter(([, items]) => items.length > 0);
  const pending = config.data ? diffConfig(config.data.published, config.data.draft).length : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Resumen del portal"
        description="Trazabilidad de los datos del sitio público: de dónde viene cada dato, qué componente lo muestra y qué se puede configurar."
      />

      <Card title="Catálogo">
        <dl aria-label="Cifras del catálogo" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STAT_LABELS.map(([key, label]) => (
            <div key={key} className="rounded-lg bg-canvas-cream p-4">
              <dt className="text-label-md text-neutral-muted">{label}</dt>
              <dd className="text-title-lg font-bold text-on-surface">{stats[key]}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Publicación">
        {config.isPending ? (
          <Loading />
        ) : config.isError ? (
          <Err error={config.error} />
        ) : (
          <div className="flex flex-col gap-2 text-body-sm text-on-surface">
            <p>
              Versión publicada: <strong>{config.data.version}</strong>
            </p>
            <p>
              {config.data.publishedAt
                ? `Publicada por ${config.data.publishedBy ?? 'desconocido'} el ${fmtDate(config.data.publishedAt)}.`
                : 'Aún no se ha publicado ninguna configuración.'}
            </p>
            <p>
              Cambios pendientes en el borrador: <strong>{pending}</strong>{' '}
              <Link
                to={`${PORTAL_ROOT}/publicacion`}
                className="font-semibold text-secondary hover:underline"
              >
                Ir a Publicación
              </Link>
            </p>
          </div>
        )}
      </Card>

      <Card
        title="Estado de las fuentes"
        description="Según las últimas consultas que hizo el servidor del portal."
      >
        {sources.isPending ? (
          <Loading />
        ) : sources.isError ? (
          <Err error={sources.error} />
        ) : (
          <ul className="flex flex-col">
            {SOURCES.map((s) => {
              const g = grouped.get(s.id);
              const health = g?.health ?? 'none';
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border-subtle py-2 text-body-sm first:border-t-0"
                >
                  <span className="font-semibold text-on-surface">{s.name}</span>
                  <Badge tone={HEALTH_TONE[health]}>{HEALTH_LABEL[health]}</Badge>
                  <span className="ml-auto text-label-sm text-neutral-muted">
                    Última actualización: {fmtDate(g?.lastOkAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title="Errores recientes">
        {sources.isPending ? (
          <Loading />
        ) : sources.isError ? (
          <Err error={sources.error} />
        ) : errors.length === 0 ? (
          <p className="text-body-sm text-neutral-muted">Sin errores registrados.</p>
        ) : (
          <ul className="flex flex-col">
            {errors.map(([key, s]) => (
              <li key={key} className="border-t border-border-subtle py-2 text-body-sm first:border-t-0">
                <span className="font-semibold text-on-surface">{key}</span>{' '}
                <span className="text-label-sm text-neutral-muted">{fmtDate(s.lastErrorAt)}</span>
                <p className="text-error">{s.lastError}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title="Hallazgos de la auditoría"
        description="Puntos detectados al revisar el código del sitio público."
      >
        <div className="flex flex-col gap-4">
          {findings.map(([kind, items]) => (
            <section key={kind} aria-label={FINDING_LABEL[kind]}>
              <h3 className="text-label-md font-semibold text-on-surface">
                {FINDING_LABEL[kind]} <Badge>{items.length}</Badge>
              </h3>
              <ul className="mt-1 list-disc pl-5 text-body-sm text-on-surface-variant">
                {items.map((f) => (
                  <li key={f.text}>{f.text}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Card>
    </div>
  );
}
