import { useState } from 'react';
import { COMPONENTS, ENDPOINTS, SOURCES, type Endpoint, type Source } from '@/domain/ui-config/catalog';
import { Badge, Card, Field, Input, Loading, PageHeader, fmtDate } from '../news-admin/ui';
import {
  HEALTH_LABEL,
  HEALTH_TONE,
  PORTAL_ROOT,
  groupBySource,
  healthOf,
  portalErrorText,
  useSources,
} from './portal-queries';

const KIND_LABEL: Record<Source['kind'], string> = {
  metrik: 'Sistema de información',
  collab: 'API externa (ETL)',
  orcid: 'API pública externa',
  news: 'Backend propio',
  store: 'Almacén local',
};

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const sourceText = (s: Source) =>
  norm([s.name, s.kind, KIND_LABEL[s.kind], s.description, s.env, s.cache].join(' '));
const endpointText = (e: Endpoint) =>
  norm([e.path, e.description, e.params.join(' '), e.bffTransform, e.client].join(' '));

/** Fuentes de datos del portal: configuración (solo nombres de variables), salud por recurso y endpoints. Solo lectura. */
export function SourcesView() {
  const [q, setQ] = useState('');
  const sources = useSources();
  const grouped = groupBySource(sources.data?.sources);
  const needle = norm(q.trim());
  const visible = SOURCES.map((s) => {
    const all = ENDPOINTS.filter((e) => e.sources.includes(s.id));
    const own = !needle || sourceText(s).includes(needle);
    return { source: s, endpoints: own ? all : all.filter((e) => endpointText(e).includes(needle)), own };
  }).filter((v) => v.own || v.endpoints.length > 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Fuentes de datos"
        description="De dónde obtiene datos el sitio público, su caché, su salud y los endpoints que los exponen."
      />
      <p className="rounded-xl border border-border-subtle bg-surface-container-lowest p-4 text-body-sm text-on-surface">
        Los endpoints no se editan desde el portal: cambiar un contrato exige validar sus dependencias en el
        código (BFF, cliente y componentes).
      </p>
      <div className="max-w-md">
        <Field label="Buscar fuente o endpoint">
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
      </div>
      {visible.length === 0 && (
        <p className="text-body-sm text-neutral-muted">Ninguna fuente coincide con la búsqueda.</p>
      )}
      {visible.map(({ source: s, endpoints }) => {
        const g = grouped.get(s.id);
        return (
          <Card
            key={s.id}
            title={s.name}
            actions={<Badge>{KIND_LABEL[s.kind]}</Badge>}
            description={s.description}
          >
            <dl className="grid gap-x-6 gap-y-2 text-body-sm sm:grid-cols-2">
              <div>
                <dt className="text-label-md text-neutral-muted">Variable de entorno</dt>
                <dd>
                  <code>{s.env}</code>
                </dd>
              </div>
              <div>
                <dt className="text-label-md text-neutral-muted">Política de caché</dt>
                <dd>{s.cache}</dd>
              </div>
            </dl>

            <h3 className="mt-5 mb-2 text-label-md font-semibold text-on-surface">Salud por recurso</h3>
            {sources.isPending ? (
              <Loading what="Cargando salud" />
            ) : sources.isError ? (
              <p className="text-body-md text-error" role="alert">
                {portalErrorText(sources.error)}
              </p>
            ) : !g ? (
              <p className="text-body-sm text-neutral-muted">
                Sin datos aún: nadie ha consultado esta fuente.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <caption className="sr-only">Salud de los recursos de {s.name}</caption>
                  <thead className="text-label-sm text-neutral-muted">
                    <tr>
                      <th scope="col" className="py-1 pr-3">
                        Recurso
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Estado
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Última sincronización
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Respuesta
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Aciertos / errores
                      </th>
                      <th scope="col" className="py-1">
                        Último error
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.resources.map(({ resource, stat }) => {
                      const h = healthOf(stat.lastOkAt, stat.lastErrorAt);
                      return (
                        <tr key={resource} className="border-t border-border-subtle align-top">
                          <th scope="row" className="py-1.5 pr-3 font-semibold">
                            {resource}
                          </th>
                          <td className="py-1.5 pr-3">
                            <Badge tone={HEALTH_TONE[h]}>{HEALTH_LABEL[h]}</Badge>
                          </td>
                          <td className="py-1.5 pr-3">{fmtDate(stat.lastOkAt)}</td>
                          <td className="py-1.5 pr-3">{stat.lastMs == null ? '—' : `${stat.lastMs} ms`}</td>
                          <td className="py-1.5 pr-3">
                            {stat.okCount} / {stat.errorCount}
                          </td>
                          <td className="py-1.5 text-error">
                            {stat.lastError ? `${stat.lastError} (${fmtDate(stat.lastErrorAt)})` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="mt-5 mb-2 text-label-md font-semibold text-on-surface">
              Endpoints ({endpoints.length})
            </h3>
            {endpoints.length === 0 ? (
              <p className="text-body-sm text-neutral-muted">Sin endpoints que coincidan.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {endpoints.map((e) => {
                  const consumers = COMPONENTS.filter((c) => c.uses.some((u) => u.endpoint === e.id));
                  return (
                    <li key={e.id} className="rounded-lg border border-border-subtle p-3 text-body-sm">
                      <p>
                        <Badge>{e.method}</Badge> <code className="font-semibold">{e.path}</code>
                      </p>
                      <p className="mt-1 text-on-surface-variant">{e.description}</p>
                      <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                        <div>
                          <dt className="text-label-sm text-neutral-muted">Parámetros</dt>
                          <dd>{e.params.length ? e.params.join(', ') : 'Ninguno'}</dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-neutral-muted">Cliente frontend</dt>
                          <dd>{e.client || 'Sin consumidor'}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-label-sm text-neutral-muted">Transformación del BFF</dt>
                          <dd>{e.bffTransform}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-label-sm text-neutral-muted">Componentes que lo consumen</dt>
                          <dd>{consumers.length ? consumers.map((c) => c.name).join(', ') : 'Ninguno'}</dd>
                        </div>
                      </dl>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}
