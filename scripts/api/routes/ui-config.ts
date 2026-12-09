// Configuración de UI: lectura pública de lo publicado y portal administrativo (borrador, publicación,
// historial, auditoría y salud de fuentes). El portal se autoriza con el IAM de noticias (portal-auth.ts),
// no con CRIS_ADMIN_TOKEN; el router lo despacha antes del gate de token.
import es from '../../../src/i18n/locales/es.ts';
import { CATALOG_OPTIONS } from '../../../src/domain/ui-config/options.ts';
import {
  diffConfig,
  discardDraft,
  parseDocument,
  publishDraft,
  rollbackDraft,
  textKeysOf,
  updateDraft,
  validateConfig,
  type Actor,
  type AuditEntry,
  type ConfigDocument,
} from '../../../src/domain/ui-config/ui-config.ts';
import { sourceHealth } from '../cache.ts';
import { jsonField, pageParams, readBody, saveOr500, tooLarge } from '../http.ts';
import { requirePortal, type PortalUser } from '../portal-auth.ts';
import type { ApiContext } from '../context.ts';
import type { RequestContext, Route } from '../router.ts';

const MAX_CONFIG_BYTES = 256 * 1024;
const MAX_AUDIT_PAGE = 50;
const TEXT_KEYS: ReadonlySet<string> = textKeysOf(es);
const STALE = 'La configuración cambió mientras editabas. Recarga para ver la versión actual.';

const load = async (ctx: ApiContext) => parseDocument(await ctx.uiConfig.read());
const toActor = ({ id, name }: PortalUser): Actor => ({ id, name });

/** Vista del portal: el documento sin `audit` ni las configs del historial, más quién consulta. */
const view = (doc: ConfigDocument, user: PortalUser) => ({
  version: doc.version,
  draft: doc.draft,
  published: doc.published,
  publishedAt: doc.publishedAt,
  publishedBy: doc.publishedBy,
  history: doc.history.map(({ version, publishedAt, publishedBy }) => ({
    version,
    publishedAt,
    publishedBy,
  })),
  user: { id: user.id, name: user.name, permissions: user.permissions },
});

const isVersion = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** Lee un campo entero del cuerpo; `null` si el cuerpo no es un objeto JSON o el campo no es un entero. */
function intField(body: Buffer, key: string) {
  const f = jsonField(body, key);
  return f.kind === 'value' && isVersion(f.value) ? f.value : null;
}

/**
 * Lee, comprueba la versión y guarda: la lógica común de las escrituras. `change` devuelve el documento nuevo
 * o una respuesta ya enviada (undefined = respondió).
 * ponytail: leer-comprobar-escribir sin bloqueo entre procesos; dos ediciones simultáneas podrían pisarse.
 */
async function mutate(
  rc: RequestContext,
  user: PortalUser,
  version: number,
  change: (doc: ConfigDocument) => ConfigDocument | undefined,
) {
  const { ctx, send } = rc;
  const doc = await load(ctx);
  if (doc.version !== version) return send(409, { detail: STALE, version: doc.version });
  const next = change(doc);
  if (!next) return;
  const saved = await saveOr500(send, 'No se pudo guardar la configuración', () => ctx.uiConfig.write(next));
  if (saved) send(200, view(next, user), true);
}

const publicConfig: Route = {
  match: /^\/api\/ui-config$/,
  async handler({ ctx, send }) {
    const doc = await load(ctx);
    return send(200, { version: doc.version, config: doc.published });
  },
};

const getConfig: Route = {
  match: /^\/api\/portal\/config$/,
  methods: ['GET'],
  async handler(rc) {
    const user = await requirePortal(rc, 'portal.view');
    if (user) rc.send(200, view(await load(rc.ctx), user), true);
  },
};

const putDraft: Route = {
  match: /^\/api\/portal\/config\/draft$/,
  methods: ['PUT'],
  async handler(rc) {
    const user = await requirePortal(rc, 'portal.edit');
    if (!user) return;
    const body = await readBody(rc.req, MAX_CONFIG_BYTES);
    if (!body) return tooLarge(rc.send, '256 KB');
    const version = intField(body, 'version');
    const draft = jsonField(body, 'draft');
    if (version === null || draft.kind !== 'value')
      return rc.send(400, { detail: 'Se espera { "version": n, "draft": {…} }' });
    return mutate(rc, user, version, (doc) => {
      const checked = validateConfig(draft.value, CATALOG_OPTIONS, TEXT_KEYS);
      if (!checked.ok)
        return void rc.send(400, { detail: 'Configuración inválida.', errors: checked.errors });
      return updateDraft(doc, checked.value, toActor(user), new Date().toISOString());
    });
  },
};

const discard: Route = {
  match: /^\/api\/portal\/config\/draft$/,
  methods: ['DELETE'],
  async handler(rc) {
    const user = await requirePortal(rc, 'portal.admin');
    if (!user) return;
    const version = Number(rc.sp.get('version'));
    if (!isVersion(version) || !rc.sp.get('version')) return rc.send(400, { detail: 'Se espera ?version=n' });
    return mutate(rc, user, version, (doc) => discardDraft(doc, toActor(user), new Date().toISOString()));
  },
};

const rollback: Route = {
  match: /^\/api\/portal\/config\/rollback$/,
  methods: ['PUT'],
  async handler(rc) {
    const user = await requirePortal(rc, 'portal.admin');
    if (!user) return;
    const body = await readBody(rc.req, MAX_CONFIG_BYTES);
    if (!body) return tooLarge(rc.send, '256 KB');
    const version = intField(body, 'version');
    const to = intField(body, 'to');
    if (version === null || to === null)
      return rc.send(400, { detail: 'Se espera { "version": n, "to": n }' });
    return mutate(rc, user, version, (doc) => {
      const next = rollbackDraft(doc, to, toActor(user), new Date().toISOString());
      if (!next) return void rc.send(404, { detail: 'Versión no encontrada.' });
      return next;
    });
  },
};

const publish: Route = {
  match: /^\/api\/portal\/config\/published$/,
  methods: ['PUT'],
  async handler(rc) {
    const user = await requirePortal(rc, 'portal.publish');
    if (!user) return;
    const body = await readBody(rc.req, MAX_CONFIG_BYTES);
    if (!body) return tooLarge(rc.send, '256 KB');
    const version = intField(body, 'version');
    if (version === null) return rc.send(400, { detail: 'Se espera { "version": n }' });
    return mutate(rc, user, version, (doc) => {
      if (diffConfig(doc.published, doc.draft).length === 0)
        return void rc.send(400, { detail: 'No hay cambios para publicar.' });
      return publishDraft(doc, toActor(user), new Date().toISOString());
    });
  },
};

const audit: Route = {
  match: /^\/api\/portal\/audit$/,
  methods: ['GET'],
  async handler(rc) {
    if (!(await requirePortal(rc, 'portal.view'))) return;
    const { page, pageSize } = pageParams(rc.sp, MAX_AUDIT_PAGE);
    const action = rc.sp.get('action');
    const q = (rc.sp.get('q') ?? '').trim().toLowerCase();
    const items: AuditEntry[] = (await load(rc.ctx)).audit.filter(
      (e) =>
        (!action || e.action === action) &&
        (!q || e.target.toLowerCase().includes(q) || e.actor.name.toLowerCase().includes(q)),
    );
    const start = (page - 1) * pageSize;
    return rc.send(
      200,
      {
        items: items.slice(start, start + pageSize),
        total: items.length,
        page,
        pages: Math.ceil(items.length / pageSize),
      },
      true,
    );
  },
};

const sources: Route = {
  match: /^\/api\/portal\/sources$/,
  methods: ['GET'],
  async handler(rc) {
    if (!(await requirePortal(rc, 'portal.view'))) return;
    return rc.send(200, { sources: Object.fromEntries(sourceHealth) }, true);
  },
};

export const uiConfigPublicRoutes = [publicConfig];
export const portalRoutes = [getConfig, putDraft, discard, rollback, publish, audit, sources];
