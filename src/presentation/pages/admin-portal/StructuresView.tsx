import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ENDPOINTS, VIEWS, consumersOf, type Endpoint } from '@/domain/ui-config/catalog';
import { ENDPOINT_SCHEMAS } from '@/infrastructure/ui-config/endpoint-schemas';
import { schemaTree } from '@/infrastructure/ui-config/schema-tree';
import { fetchSample } from '@/infrastructure/ui-config/ui-config-api';
import { Badge, Button, Card, ErrorLine, Field, Input, Loading, PageHeader } from '../news-admin/ui';
import { PORTAL_ROOT } from './portal-queries';

const SAMPLE_ARRAY_LIMIT = 3;
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const viewName = (id: string) => VIEWS.find((v) => v.id === id)?.name ?? id;

/** Recorta cada array a sus primeros elementos y anota cuántos se omitieron (con la ruta del array). */
function trimArrays(value: unknown) {
  const omitted: { path: string; count: number }[] = [];
  const walk = (v: unknown, p: string): unknown => {
    if (Array.isArray(v)) {
      if (v.length > SAMPLE_ARRAY_LIMIT)
        omitted.push({ path: p || '(raíz)', count: v.length - SAMPLE_ARRAY_LIMIT });
      return v.slice(0, SAMPLE_ARRAY_LIMIT).map((x) => walk(x, `${p}[]`));
    }
    if (v && typeof v === 'object')
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, p ? `${p}.${k}` : k)]));
    return v;
  };
  return { value: walk(value, ''), omitted };
}

/** Misma relación que consumersOf: igual, o una es prefijo/hijo de la otra. */
const related = (a: string, b: string) =>
  a === b || a.startsWith(`${b}.`) || a.startsWith(`${b}[`) || b.startsWith(`${a}.`) || b.startsWith(`${a}[`);
const depthOf = (path: string) => path.split('.').length - 1;
const leafOf = (path: string) => path.split('.').pop() ?? path;

/** Estructuras JSON: propiedades de cada endpoint, quién las consume y una respuesta real recortada. */
export function StructuresView() {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const needle = norm(q.trim());
  const list = ENDPOINTS.filter((e) => !needle || norm(`${e.path} ${e.description}`).includes(needle));
  const endpoint = ENDPOINTS.find((e) => e.id === selected);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Estructuras JSON"
        description="Propiedades que devuelve cada endpoint y los componentes del sitio que las usan."
      />
      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Card title="Endpoints">
          <Field label="Buscar endpoint">
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          {list.length === 0 ? (
            <p className="mt-3 text-body-sm text-neutral-muted">Ningún endpoint coincide.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-1">
              {list.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    aria-pressed={selected === e.id}
                    onClick={() => setSelected(e.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-body-sm break-all ${
                      selected === e.id
                        ? 'bg-cta-sage font-semibold text-primary'
                        : 'hover:bg-surface-cream-alt'
                    }`}
                  >
                    {e.path}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {endpoint ? (
          <EndpointDetail key={endpoint.id} endpoint={endpoint} />
        ) : (
          <Card>
            <p className="text-body-sm text-neutral-muted">Elige un endpoint para ver su estructura.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function EndpointDetail({ endpoint }: { endpoint: Endpoint }) {
  const [onlyUnused, setOnlyUnused] = useState(false);
  const rows = useMemo(() => {
    const schema = ENDPOINT_SCHEMAS[endpoint.id];
    if (!schema) return null;
    return schemaTree(schema).map((n) => {
      const consumers = consumersOf(endpoint.id, n.path);
      const views = [...new Set(consumers.flatMap((c) => c.views))];
      return { ...n, consumers, views };
    });
  }, [endpoint.id]);
  const shown = rows?.filter((r) => !onlyUnused || r.consumers.length === 0);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card title={endpoint.path} description={endpoint.description}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-body-sm">
            <input type="checkbox" checked={onlyUnused} onChange={(e) => setOnlyUnused(e.target.checked)} />
            Mostrar solo propiedades sin uso
          </label>
        </div>
        {!shown ? (
          <p className="text-body-sm text-neutral-muted">Este endpoint no tiene esquema registrado.</p>
        ) : shown.length === 0 ? (
          <p className="text-body-sm text-neutral-muted">
            {onlyUnused
              ? 'Todas las propiedades tienen algún consumidor.'
              : 'El esquema no tiene propiedades.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">Propiedades de {endpoint.path}</caption>
              <thead className="text-label-sm text-neutral-muted">
                <tr>
                  <th scope="col" className="py-1 pr-3">
                    Propiedad
                  </th>
                  <th scope="col" className="py-1 pr-3">
                    Tipo
                  </th>
                  <th scope="col" className="py-1">
                    Consumidores
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.path} data-path={r.path} className="border-t border-border-subtle align-top">
                    <th
                      scope="row"
                      title={r.path}
                      className="py-1.5 pr-3 font-semibold"
                      style={{ paddingLeft: `${depthOf(r.path) * 16}px` }}
                    >
                      <code>{leafOf(r.path)}</code>
                    </th>
                    <td className="py-1.5 pr-3">
                      {r.type}
                      {r.optional && <span className="text-neutral-muted"> · opcional</span>}
                      {r.nullable && <span className="text-neutral-muted"> · puede ser nulo</span>}
                    </td>
                    <td className="py-1.5">
                      <div className="flex flex-wrap gap-1">
                        {r.consumers.length === 0 && <Badge tone="warn">Sin uso</Badge>}
                        {r.views.length > 1 && <Badge tone="ok">Varias vistas</Badge>}
                      </div>
                      <ul className="mt-1 flex flex-col gap-1">
                        {r.consumers.map((c) => {
                          const transforms = c.uses
                            .filter((x) => x.endpoint === endpoint.id && related(x.path, r.path))
                            .map((x) => x.transform);
                          return (
                            <li key={c.id}>
                              <span className="font-semibold">{c.name}</span>
                              <span className="text-neutral-muted">
                                {' '}
                                · {c.views.map(viewName).join(', ')}
                                {transforms[0] ? ` · ${[...new Set(transforms)].join('; ')}` : ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <SampleCard endpoint={endpoint} />
    </div>
  );
}

function SampleCard({ endpoint }: { endpoint: Endpoint }) {
  const params = [...endpoint.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
  const [values, setValues] = useState<Record<string, string>>({});
  const sample = useMutation({ mutationFn: (path: string) => fetchSample(path) });
  const ready = params.every((p) => (values[p] ?? '').trim() !== '');
  const resolved = endpoint.path.replace(/\{(\w+)\}/g, (_m, p: string) =>
    encodeURIComponent((values[p] ?? '').trim()),
  );
  const trimmed = sample.isSuccess ? trimArrays(sample.data) : null;

  return (
    <Card
      title="Respuesta real"
      description="Consulta la ruta pública y muestra el JSON (arrays recortados a los 3 primeros elementos)."
    >
      {params.length > 0 && (
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          {params.map((p) => (
            <Field key={p} label={`Valor de ${p}`}>
              <Input
                value={values[p] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [p]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
      )}
      <Button variant="primary" disabled={!ready || sample.isPending} onClick={() => sample.mutate(resolved)}>
        Ver respuesta real
      </Button>
      <div className="mt-4">
        {sample.isPending && <Loading what="Consultando" />}
        {sample.isError && <ErrorLine error={sample.error} />}
        {trimmed && (
          <>
            {trimmed.omitted.length > 0 && (
              <p role="status" className="mb-2 text-label-sm text-neutral-muted">
                Se omitieron elementos: {trimmed.omitted.map((o) => `${o.path} (${o.count} más)`).join(', ')}.
              </p>
            )}
            <pre className="max-h-[32rem] overflow-auto rounded-lg bg-canvas-cream p-3 text-label-sm">
              {JSON.stringify(trimmed.value, null, 2)}
            </pre>
          </>
        )}
      </div>
    </Card>
  );
}
