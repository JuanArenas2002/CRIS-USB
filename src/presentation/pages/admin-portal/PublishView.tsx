import { diffConfig } from '@/domain/ui-config/ui-config';
import { portalApi } from '@/infrastructure/ui-config/ui-config-api';
import { useConfirm } from '@/presentation/components/admin/ConfirmDialog';
import { Badge, Button, Card, Loading, PageHeader, fmtDate } from '../news-admin/ui';
import { WriteFeedback } from './ComponentDetailView';
import {
  PORTAL_ROOT,
  canDo,
  itemLabel,
  portalErrorText,
  targetLabel,
  usePortalConfig,
  usePortalWrite,
} from './portal-queries';

/** Valor de un cambio en lenguaje legible: null = sin entrada (original del código). */
function valueText(target: string, value: unknown): string {
  if (value === null || value === undefined)
    return target.startsWith('text:') ? 'Sin reemplazo' : 'Original del código';
  if (typeof value === 'string') return `«${value}»`;
  const v = value as { visible?: boolean; items?: string[]; limit?: number };
  const parts: string[] = [];
  if (v.visible !== undefined) parts.push(v.visible ? 'visible' : 'oculto');
  if (v.items) parts.push(`ítems: ${v.items.length > 0 ? v.items.map(itemLabel).join(', ') : 'ninguno'}`);
  if (v.limit !== undefined) parts.push(`límite: ${v.limit}`);
  return parts.join(' · ') || 'Original del código';
}

/** Publicación: cambios pendientes, publicar, descartar el borrador e historial con restauración. */
export function PublishView() {
  const config = usePortalConfig();
  const w = usePortalWrite();
  const [confirm, confirmDialog] = useConfirm();
  const data = config.data;
  const changes = data ? diffConfig(data.published, data.draft) : [];
  const canPublish = canDo(data, 'portal.publish');
  const canAdmin = canDo(data, 'portal.admin');

  const publish = async () => {
    if (changes.length === 0) return;
    const ok = await confirm(
      `Se publicarán ${changes.length} ${changes.length === 1 ? 'cambio' : 'cambios'}. El portal público los mostrará en aprox. 1 minuto (caché).`,
      'Publicar',
    );
    if (ok) await w.run((c) => portalApi.publish(c.version), 'Cambios publicados.');
  };
  const discard = async () => {
    const ok = await confirm(
      'Se perderán los cambios pendientes del borrador y volverá a lo publicado.',
      'Descartar',
    );
    if (ok) await w.run((c) => portalApi.discardDraft(c.version), 'Borrador descartado.');
  };
  const rollback = async (to: number) => {
    const ok = await confirm(
      `El borrador se reemplazará por la configuración de la versión ${to}. No se publica hasta que lo hagas.`,
      'Cargar en borrador',
    );
    if (ok) await w.run((c) => portalApi.rollback(c.version, to), `Versión ${to} cargada en el borrador.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Publicación"
        description="Qué cambios están en el borrador, cuándo se publicó por última vez y cómo volver a una versión anterior."
      />
      {config.isPending && <Loading />}
      {config.isError && (
        <p role="alert" className="text-body-md text-error">
          {portalErrorText(config.error)}
        </p>
      )}
      {data && (
        <>
          <Card title="Estado actual">
            <p className="text-body-sm text-on-surface">
              Versión actual: <strong>{data.version}</strong>
              {data.publishedAt ? (
                <>
                  {' '}
                  · Publicada por {data.publishedBy ?? '—'} el {fmtDate(data.publishedAt)}
                </>
              ) : (
                ' · Aún no se ha publicado nada.'
              )}
            </p>
            <p className="mt-2 text-label-md text-neutral-muted">
              Publicar no cambia el HTML prerenderizado: los cambios se aplican en el navegador al cargar la
              página.
            </p>
          </Card>

          <Card
            title={`Cambios pendientes (${changes.length})`}
            actions={
              <div className="flex flex-wrap gap-2">
                {canAdmin && (
                  <Button
                    variant="danger"
                    disabled={w.busy || changes.length === 0}
                    onClick={() => void discard()}
                  >
                    Descartar borrador
                  </Button>
                )}
                {canPublish && (
                  <Button
                    variant="primary"
                    disabled={w.busy || changes.length === 0}
                    onClick={() => void publish()}
                  >
                    Publicar
                  </Button>
                )}
              </div>
            }
          >
            {changes.length === 0 ? (
              <p className="text-body-sm text-neutral-muted">El borrador coincide con lo publicado.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {changes.map((c) => (
                  <li key={c.target} className="py-2 text-body-sm">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {targetLabel(c.target)}
                      <Badge tone={c.target.startsWith('text:') ? 'warn' : 'neutral'}>
                        {c.target.startsWith('text:') ? 'Contenido' : 'Componente'}
                      </Badge>
                    </p>
                    <p className="text-neutral-muted">Antes: {valueText(c.target, c.before)}</p>
                    <p>Después: {valueText(c.target, c.after)}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <WriteFeedback status={w.status} />
            </div>
          </Card>

          <Card title="Historial de publicaciones">
            {data.history.length === 0 ? (
              <p className="text-body-sm text-neutral-muted">Todavía no hay versiones publicadas.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {data.history.map((h) => (
                  <li
                    key={h.version}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-body-sm"
                  >
                    <span>
                      Versión <strong>{h.version}</strong> · {h.publishedBy} · {fmtDate(h.publishedAt)}
                    </span>
                    {canAdmin && (
                      <Button
                        aria-label={`Cargar en borrador la versión ${h.version}`}
                        disabled={w.busy}
                        onClick={() => void rollback(h.version)}
                      >
                        Cargar en borrador
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {confirmDialog}
        </>
      )}
    </div>
  );
}
