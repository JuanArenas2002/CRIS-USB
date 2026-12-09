import { useState } from 'react';
import { Link } from 'react-router';
import { COMPONENTS, VIEWS, type CatalogComponent, type ComponentKind } from '@/domain/ui-config/catalog';
import { Badge, Card, Field, Input, Loading, PageHeader, Select } from '../news-admin/ui';
import { changedComponentIds } from './draft-edit';
import {
  KIND_LABEL,
  PORTAL_ROOT,
  isConfigurable,
  norm,
  portalErrorText,
  usePortalConfig,
} from './portal-queries';

export const componentPath = (id: string) => `${PORTAL_ROOT}/componentes/${encodeURIComponent(id)}`;

/** Insignias de un componente (tipo, si se puede configurar, datos estáticos y borrador sin publicar). */
export function ComponentBadges({ component, changed }: { component: CatalogComponent; changed: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge>{KIND_LABEL[component.kind]}</Badge>
      <Badge tone={isConfigurable(component) ? 'ok' : 'neutral'}>
        {isConfigurable(component) ? 'Configurable' : 'Solo lectura'}
      </Badge>
      {component.uses.length === 0 && <Badge>Datos estáticos</Badge>}
      {changed && <Badge tone="warn">Borrador sin publicar</Badge>}
    </span>
  );
}

const searchText = (c: CatalogComponent) => norm([c.name, c.id, c.file].join(' '));
const modules = [...new Set(VIEWS.map((v) => v.module))];

/** Jerarquía Portal → Módulo → Vista → Sección → Componente con filtros. Un componente en varias vistas aparece en cada una. */
export function ComponentsView() {
  const config = usePortalConfig();
  const [module, setModule] = useState('');
  const [view, setView] = useState('');
  const [kind, setKind] = useState('');
  const [onlyConfigurable, setOnlyConfigurable] = useState(false);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [q, setQ] = useState('');

  const changed = config.data
    ? changedComponentIds(config.data.published, config.data.draft)
    : new Set<string>();
  const needle = norm(q.trim());
  const matches = COMPONENTS.filter(
    (c) =>
      (!kind || c.kind === kind) &&
      (!onlyConfigurable || isConfigurable(c)) &&
      (!onlyChanged || changed.has(c.id)) &&
      (!needle || searchText(c).includes(needle)),
  );
  const inView = (c: CatalogComponent, id: string) => c.views.includes(id);
  const viewsOf = (m: string) => VIEWS.filter((v) => v.module === m);
  const countModule = (m: string) => matches.filter((c) => viewsOf(m).some((v) => inView(c, v.id))).length;
  const shownViews = VIEWS.filter((v) => (!module || v.module === module) && (!view || v.id === view));
  const groups = shownViews
    .map((v) => {
      const list = matches.filter((c) => inView(c, v.id));
      const sections = [...new Set(list.map((c) => c.section))].map((s) => ({
        section: s,
        components: list.filter((c) => c.section === s),
      }));
      return { view: v, count: list.length, sections };
    })
    .filter((g) => g.count > 0);

  const pickModule = (m: string) => {
    setModule(m);
    setView('');
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Componentes"
        description="Qué muestra cada vista del sitio público, de dónde sale cada dato y qué se puede configurar."
      />
      {config.isError && (
        <p className="text-body-md text-error" role="alert">
          {portalErrorText(config.error)}
        </p>
      )}
      <Card title="Filtros">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Buscar por nombre, identificador o archivo">
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <Field label="Tipo">
            <Select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              empty="Todos"
              options={(Object.keys(KIND_LABEL) as ComponentKind[]).map((k) => ({
                value: k,
                label: KIND_LABEL[k],
              }))}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 text-body-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyConfigurable}
                onChange={(e) => setOnlyConfigurable(e.target.checked)}
              />
              Solo configurables
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyChanged}
                onChange={(e) => setOnlyChanged(e.target.checked)}
              />
              Con cambios sin publicar
            </label>
          </div>
        </div>
      </Card>

      <nav aria-label="Módulos" className="flex flex-wrap gap-2">
        {[
          { id: '', label: 'Todos', count: matches.length },
          ...modules.map((m) => ({ id: m, label: m, count: countModule(m) })),
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={module === m.id}
            onClick={() => pickModule(m.id)}
            className={`rounded-full border px-3 py-1 text-label-md ${module === m.id ? 'border-primary bg-primary text-on-primary' : 'border-border-subtle text-on-surface hover:bg-surface-cream-alt'}`}
          >
            {m.label} ({m.count})
          </button>
        ))}
      </nav>
      {module && viewsOf(module).length > 1 && (
        <nav aria-label="Vistas del módulo" className="flex flex-wrap gap-2">
          {[{ id: '', name: 'Todas las vistas' }, ...viewsOf(module)].map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={`rounded-full border px-3 py-1 text-label-sm ${view === v.id ? 'border-secondary bg-secondary/15 text-secondary' : 'border-border-subtle text-on-surface-variant hover:bg-surface-cream-alt'}`}
            >
              {v.name}
            </button>
          ))}
        </nav>
      )}

      {config.isPending && <Loading />}
      <p role="status" className="text-label-md text-neutral-muted">
        {matches.length} de {COMPONENTS.length} componentes
      </p>
      {groups.length === 0 && !config.isPending && (
        <p className="text-body-sm text-neutral-muted">Ningún componente coincide con los filtros.</p>
      )}
      {groups.map(({ view: v, count, sections }) => (
        <Card
          key={v.id}
          title={`${v.name} (${count})`}
          description={`${v.module} · ${v.path === '*' ? 'Todas las páginas' : v.path}`}
        >
          <div className="flex flex-col gap-4">
            {sections.map((s) => (
              <section key={s.section} aria-label={`${v.name}: ${s.section}`}>
                <h3 className="text-label-md font-semibold text-on-surface">
                  {s.section} <span className="font-normal text-neutral-muted">({s.components.length})</span>
                </h3>
                <ul className="mt-1 flex flex-col divide-y divide-border-subtle">
                  {s.components.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <Link
                          to={componentPath(c.id)}
                          className="font-semibold text-secondary hover:underline"
                        >
                          {c.name}
                        </Link>
                        <p className="truncate text-label-sm text-neutral-muted">
                          <code>{c.id}</code> · {c.file}
                        </p>
                      </div>
                      <ComponentBadges component={c} changed={changed.has(c.id)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
