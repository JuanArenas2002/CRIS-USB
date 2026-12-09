import { useState } from 'react';
import { useDebounce } from '@/presentation/hooks/use-debounce';
import { Card, Field, Input, Loading, PageHeader, Pager, Select, fmtDate } from '../news-admin/ui';
import { PORTAL_ROOT, portalErrorText, targetLabel, useAudit } from './portal-queries';

const SIZE = 25;
const ACTIONS = [
  { value: 'draft.update', label: 'Edición de borrador' },
  { value: 'draft.discard', label: 'Borrador descartado' },
  { value: 'draft.rollback', label: 'Restauración' },
  { value: 'publish', label: 'Publicación' },
];
const actionLabel = (a: string) => ACTIONS.find((x) => x.value === a)?.label ?? a;

const Json = ({ label, value }: { label: string; value: unknown }) => (
  <details className="text-label-sm">
    <summary className="cursor-pointer font-semibold text-secondary">{label}</summary>
    <pre className="mt-1 max-h-48 max-w-xs overflow-auto rounded bg-canvas-cream p-2">
      {JSON.stringify(value ?? null, null, 2)}
    </pre>
  </details>
);

/** Auditoría del portal: quién cambió qué en la configuración (solo lectura). */
export function PortalAuditView() {
  const [action, setAction] = useState('');
  const [text, setText] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(text.trim());
  const audit = useAudit({ page, size: SIZE, action, q });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Auditoría del portal"
        description="Registro de ediciones, descartes, restauraciones y publicaciones de la configuración del sitio."
      />
      <Card title="Cambios">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Acción">
            <Select
              empty="Todas"
              value={action}
              options={ACTIONS}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Buscar">
            <Input
              type="search"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPage(1);
              }}
            />
          </Field>
        </div>
        <div className="mt-4">
          {audit.isPending ? (
            <Loading />
          ) : audit.isError ? (
            <p className="text-body-md text-error" role="alert">
              {portalErrorText(audit.error)}
            </p>
          ) : audit.data.items.length === 0 ? (
            <p className="text-body-sm text-neutral-muted">Sin cambios registrados.</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <caption className="sr-only">Historial de cambios del portal</caption>
                  <thead className="text-label-sm text-neutral-muted">
                    <tr>
                      <th scope="col" className="py-1 pr-3">
                        Fecha
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Usuario
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Acción
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Objetivo
                      </th>
                      <th scope="col" className="py-1 pr-3">
                        Antes
                      </th>
                      <th scope="col" className="py-1">
                        Después
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.data.items.map((e, i) => (
                      <tr
                        key={`${e.at}-${e.target}-${i}`}
                        className="border-t border-border-subtle align-top"
                      >
                        <td className="py-1.5 pr-3 whitespace-nowrap">{fmtDate(e.at)}</td>
                        <td className="py-1.5 pr-3">{e.actor.name}</td>
                        <td className="py-1.5 pr-3">{actionLabel(e.action)}</td>
                        <td className="py-1.5 pr-3">{targetLabel(e.target)}</td>
                        <td className="py-1.5 pr-3">
                          <Json label="Ver" value={e.before} />
                        </td>
                        <td className="py-1.5">
                          <Json label="Ver" value={e.after} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager
                total={audit.data.total}
                limit={SIZE}
                offset={(audit.data.page - 1) * SIZE}
                onChange={(offset) => setPage(Math.floor(offset / SIZE) + 1)}
              />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
