import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { COMPONENTS, ENDPOINTS, SOURCES, VIEWS, type CatalogComponent } from '@/domain/ui-config/catalog';
import { resolveComponent, type ComponentConfig } from '@/domain/ui-config/ui-config';
import { Badge, Button, Card, Field, Input, Loading, PageHeader, StatusLine } from '../news-admin/ui';
import { ComponentBadges } from './ComponentsView';
import {
  editorFromConfig,
  editorToConfig,
  limitProblem,
  moveItem,
  resetComponent,
  setComponent,
  toggleChecked,
  changedComponentIds,
  type EditorState,
} from './draft-edit';
import {
  PORTAL_ROOT,
  canDo,
  isConfigurable,
  itemLabel,
  portalErrorText,
  usePortalConfig,
  useSaveDraft,
  type WriteStatus,
} from './portal-queries';

/** Resultado de una escritura: mensaje en aria-live y, si la config era inválida, la lista de problemas. */
export function WriteFeedback({ status }: { status: WriteStatus }) {
  return (
    <div aria-live="polite" className="flex flex-col gap-1">
      <StatusLine status={status} />
      {status.errors && status.errors.length > 0 && (
        <ul className="list-disc pl-5 text-label-sm text-error">
          {status.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Texto corto de lo que una entrada de config hace con un componente (sin entrada = original del código). */
function describe(c: CatalogComponent, cfg: ComponentConfig | undefined): string {
  const r = resolveComponent(c.options, cfg);
  const parts: string[] = [];
  if (c.options.hideable) parts.push(r.visible ? 'visible' : 'oculto');
  if (c.options.items) parts.push(`ítems: ${r.items.length > 0 ? r.items.map(itemLabel).join(', ') : 'ninguno'}`);
  if (c.options.limit) parts.push(`límite: ${r.limit}`);
  return parts.length > 0 ? parts.join(' · ') : 'No configurable';
}

const apiTag = <Badge tone="ok">Dato de API</Badge>;

/** Detalle de un componente: trazabilidad completa y, con portal.edit, editor del borrador (nunca publica). */
export function ComponentDetailView() {
  const { id = '' } = useParams();
  const component = COMPONENTS.find((c) => c.id === id);
  const config = usePortalConfig();
  const crumbs = [
    { label: 'Portal', to: PORTAL_ROOT },
    { label: 'Componentes', to: `${PORTAL_ROOT}/componentes` },
  ];

  if (!component)
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title="Componente no encontrado" />
        <p role="alert" className="text-body-md text-error">
          No existe un componente con el identificador «{id}» en el catálogo.
        </p>
      </div>
    );

  const endpoints = [...new Set(component.uses.map((u) => u.endpoint))].map((path) => {
    const ep = ENDPOINTS.find((e) => e.path === path);
    return { path, sources: (ep?.sources ?? []).map((s) => SOURCES.find((x) => x.id === s)?.name ?? s) };
  });
  const views = component.views.map((v) => VIEWS.find((x) => x.id === v)).filter((v) => v !== undefined);
  const changed = config.data ? changedComponentIds(config.data.published, config.data.draft).has(id) : false;
  const canEdit = canDo(config.data, 'portal.edit') && isConfigurable(component);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={crumbs}
        title={component.name}
        description={`Identificador ${component.id}`}
        meta={<ComponentBadges component={component} changed={changed} />}
      />

      <Card title="Identificación">
        <dl className="grid gap-x-6 gap-y-3 text-body-sm sm:grid-cols-2">
          <div>
            <dt className="text-label-md text-neutral-muted">Identificador</dt>
            <dd>
              <code>{component.id}</code>
            </dd>
          </div>
          <div>
            <dt className="text-label-md text-neutral-muted">Sección</dt>
            <dd>{component.section}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-label-md text-neutral-muted">Archivo</dt>
            <dd>
              <code>{component.file}</code>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-label-md text-neutral-muted">Vistas</dt>
            <dd>
              <ul className="list-disc pl-5">
                {views.map((v) => (
                  <li key={v.id}>
                    {v.name}: se verá en <code>{v.path === '*' ? 'todas las páginas' : v.path}</code>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </Card>

      <Card
        title="Fuentes y propiedades de datos"
        actions={apiTag}
        description="Datos que llegan de la API y transformaciones que el frontend les aplica."
      >
        {component.uses.length === 0 ? (
          <p className="text-body-sm text-neutral-muted">
            Datos estáticos: este componente no consume endpoints.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-1 text-body-sm">
              {endpoints.map((e) => (
                <li key={e.path}>
                  <code>{e.path}</code>
                  {e.sources.length > 0 && (
                    <span className="text-neutral-muted"> · {e.sources.join(', ')}</span>
                  )}
                </li>
              ))}
            </ul>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-body-sm">
                <caption className="sr-only">Propiedades JSON usadas por el componente</caption>
                <thead className="text-label-md text-neutral-muted">
                  <tr>
                    <th scope="col" className="py-1 pr-4">
                      Endpoint
                    </th>
                    <th scope="col" className="py-1 pr-4">
                      Propiedad
                    </th>
                    <th scope="col" className="py-1">
                      <Badge>Calculado en el frontend</Badge>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {component.uses.map((u) => (
                    <tr key={`${u.endpoint}|${u.path}`} className="border-t border-border-subtle align-top">
                      <td className="py-1 pr-4">
                        <code>{u.endpoint}</code>
                      </td>
                      <td className="py-1 pr-4">
                        <code>{u.path}</code>
                      </td>
                      <td className="py-1">{u.transform}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link
              to={`${PORTAL_ROOT}/estructuras`}
              className="text-label-md font-semibold text-secondary hover:underline"
            >
              Ver la estructura de estos endpoints en Estructuras JSON
            </Link>
          </div>
        )}
      </Card>

      <Card title="Textos" actions={<Badge tone="warn">Contenido administrable</Badge>}>
        {(component.texts ?? []).length === 0 ? (
          <p className="text-body-sm text-neutral-muted">Este componente no declara textos administrables.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-body-sm">
            {(component.texts ?? []).map((p) => (
              <li key={p}>
                <Link
                  to={`${PORTAL_ROOT}/contenido?prefijo=${encodeURIComponent(p)}`}
                  className="font-semibold text-secondary hover:underline"
                >
                  <code>{p}</code>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Estado de publicación">
        {config.isPending ? (
          <Loading />
        ) : config.isError ? (
          <p role="alert" className="text-body-md text-error">
            {portalErrorText(config.error)}
          </p>
        ) : (
          <dl className="grid gap-3 text-body-sm sm:grid-cols-3">
            <div>
              <dt className="text-label-md text-neutral-muted">Publicado</dt>
              <dd>{describe(component, config.data.published.components[id])}</dd>
            </div>
            <div>
              <dt className="text-label-md text-neutral-muted">Borrador</dt>
              <dd>{describe(component, config.data.draft.components[id])}</dd>
            </div>
            <div>
              <dt className="text-label-md text-neutral-muted">Original del código</dt>
              <dd>{describe(component, undefined)}</dd>
            </div>
          </dl>
        )}
      </Card>

      {config.data && canEdit && (
        <ComponentEditor
          key={id}
          component={component}
          initial={config.data.draft.components[id]}
          hasEntry={Boolean(config.data.draft.components[id])}
        />
      )}
    </div>
  );
}

function ComponentEditor({
  component,
  initial,
  hasEntry,
}: {
  component: CatalogComponent;
  initial: ComponentConfig | undefined;
  hasEntry: boolean;
}) {
  const { options } = component;
  const [state, setState] = useState<EditorState>(() => editorFromConfig(options, initial));
  const w = useSaveDraft();
  const problem = limitProblem(options, state.limit);
  const required = options.items?.required ?? [];
  const fixed = options.items?.fixed === true;

  return (
    <Card
      title="Editar en el borrador"
      description="Los cambios se guardan en el borrador; se publican desde Publicación."
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (problem) return;
          void w.save((draft) => setComponent(draft, component.id, editorToConfig(options, state)));
        }}
      >
        {options.hideable && (
          <label className="flex items-center gap-2 text-body-sm font-semibold">
            <input
              type="checkbox"
              checked={state.visible}
              onChange={(e) => setState({ ...state, visible: e.target.checked })}
            />
            Visible en el portal
          </label>
        )}

        {options.items && (
          <fieldset className="flex flex-col gap-1">
            <legend className="text-label-md font-semibold text-on-surface">
              {fixed
                ? 'Datos (activa o desactiva cada dato; el orden lo fija la vista)'
                : 'Ítems (marca los que se muestran y ordénalos)'}
            </legend>
            <ul className="flex flex-col divide-y divide-border-subtle">
              {state.order.map((item, i) => (
                <li key={item} className="flex items-center gap-3 py-1.5">
                  <label className="flex flex-1 items-center gap-2 text-body-sm">
                    <input
                      type="checkbox"
                      checked={state.checked.includes(item)}
                      disabled={required.includes(item)}
                      onChange={() => setState(toggleChecked(state, options, item))}
                    />
                    {itemLabel(item)}
                    {required.includes(item) && <Badge>Obligatorio</Badge>}
                  </label>
                  {itemLabel(item) !== item && (
                    <code className="text-label-sm text-neutral-muted">{item}</code>
                  )}
                  {!fixed && (
                    <>
                      <Button
                        aria-label={`Subir ${itemLabel(item)}`}
                        disabled={i === 0}
                        onClick={() => setState({ ...state, order: moveItem(state.order, i, -1) })}
                      >
                        Subir
                      </Button>
                      <Button
                        aria-label={`Bajar ${itemLabel(item)}`}
                        disabled={i === state.order.length - 1}
                        onClick={() => setState({ ...state, order: moveItem(state.order, i, 1) })}
                      >
                        Bajar
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </fieldset>
        )}

        {options.limit && (
          <div className="max-w-xs">
            <Field
              label={`Límite (${options.limit.min} a ${options.limit.max})`}
              hint={`Original: ${options.limit.default}`}
            >
              <Input
                type="number"
                min={options.limit.min}
                max={options.limit.max}
                value={state.limit}
                aria-invalid={problem ? true : undefined}
                onChange={(e) => setState({ ...state, limit: e.target.value })}
              />
            </Field>
            {problem && (
              <p role="alert" className="mt-1 text-label-sm text-error">
                {problem}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={w.busy || Boolean(problem)}>
            Guardar en borrador
          </Button>
          <Button
            disabled={w.busy || !hasEntry}
            onClick={async () => {
              const next = await w.save(
                (draft) => resetComponent(draft, component.id),
                'Se restableció el original en el borrador.',
              );
              if (next) setState(editorFromConfig(options, undefined));
            }}
          >
            Restablecer al original
          </Button>
        </div>
        <WriteFeedback status={w.status} />
      </form>
    </Card>
  );
}
