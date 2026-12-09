import { z } from 'zod';
import type { AuditEntry, UiConfig } from '@/domain/ui-config/ui-config';
import { ApiError, createApiClient } from '@/infrastructure/http/api-client';
import { csrfToken } from '@/infrastructure/news/news-http';
import { BASE } from '@/shared/base';

// Esquema laxo pero tipado: el BFF ya valida contra el catálogo; aquí solo se asegura la forma.
const componentSchema = z.object({
  visible: z.boolean().optional(),
  items: z.array(z.string()).optional(),
  limit: z.number().optional(),
});
const uiConfigSchema: z.ZodType<UiConfig> = z.object({
  components: z.record(z.string(), componentSchema),
  texts: z.object({
    es: z.record(z.string(), z.string()).optional(),
    en: z.record(z.string(), z.string()).optional(),
    pt: z.record(z.string(), z.string()).optional(),
  }),
});
const publishedSchema = z.object({ version: z.number(), config: uiConfigSchema });

/** Fuente de la config publicada (pública, sin sesión). */
export type UiConfigSource = (signal?: AbortSignal) => Promise<UiConfig>;

const get = createApiClient({ baseUrl: BASE });
export const publishedConfigSource: UiConfigSource = async (signal) =>
  (await get('/api/ui-config', publishedSchema, signal)).config;

// ---- Panel admin (/api/portal/*, sesión del panel de noticias) ----

const portalConfigSchema = z.object({
  version: z.number(),
  draft: uiConfigSchema,
  published: uiConfigSchema,
  publishedAt: z.string().nullable(),
  publishedBy: z.string().nullable(),
  history: z.array(z.object({ version: z.number(), publishedAt: z.string(), publishedBy: z.string() })),
  user: z.object({ id: z.number(), name: z.string(), permissions: z.array(z.string()) }),
});
export type PortalConfig = z.infer<typeof portalConfigSchema>;

const auditSchema: z.ZodType<{ items: AuditEntry[]; total: number; page: number; pages: number }> = z.object({
  items: z.array(
    z.object({
      at: z.string(),
      actor: z.object({ id: z.number(), name: z.string() }),
      action: z.enum(['draft.update', 'draft.discard', 'draft.rollback', 'publish']),
      target: z.string(),
      before: z.unknown(),
      after: z.unknown(),
    }),
  ),
  total: z.number(),
  page: z.number(),
  pages: z.number(),
});
export type AuditPage = z.infer<typeof auditSchema>;

const sourceStatSchema = z.object({
  lastOkAt: z.string().nullable(),
  lastErrorAt: z.string().nullable(),
  lastError: z.string().nullable(),
  lastMs: z.number().nullable(),
  okCount: z.number(),
  errorCount: z.number(),
});
const sourcesSchema = z.object({ sources: z.record(z.string(), sourceStatSchema) });
export type SourcesStatus = z.infer<typeof sourcesSchema>;

/** Error de la API del portal; en 400 de validación `errors` trae cada problema (también unidos en el mensaje). */
export class PortalApiError extends ApiError {
  readonly errors: string[];
  readonly currentVersion: number | undefined;
  constructor(status: number, message: string, errors: string[] = [], currentVersion?: number) {
    super(status, message);
    this.errors = errors;
    this.currentVersion = currentVersion;
  }
}

function detailOf(body: unknown, status: number): { message: string; errors: string[]; version?: number } {
  const b = (body ?? {}) as { detail?: unknown; errors?: unknown; version?: unknown };
  const errors = Array.isArray(b.errors) ? b.errors.filter((e): e is string => typeof e === 'string') : [];
  const detail = typeof b.detail === 'string' ? b.detail : `Error inesperado (${status}).`;
  return {
    message: errors.length > 0 ? `${detail}: ${errors.join(' · ')}` : detail,
    errors,
    version: typeof b.version === 'number' ? b.version : undefined,
  };
}

async function call<T>(
  path: string,
  schema: z.ZodType<T>,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/portal${path}`, {
      method,
      credentials: 'same-origin',
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken() } : {}),
      },
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.', 'network');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const d = detailOf(body, res.status);
    throw new PortalApiError(res.status, d.message, d.errors, d.version);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    console.error(`Contrato roto en ${path}`, parsed.error.issues);
    throw new ApiError(res.status, 'Respuesta inesperada del servidor.', 'contract');
  }
  return parsed.data;
}

export interface AuditParams {
  page?: number;
  size?: number;
  action?: string;
  q?: string;
}

/** Respuesta real de una ruta pública (BFF `/api/...` o proxy de noticias `/news-api/...`) para inspeccionar su forma. */
export async function fetchSample(path: string): Promise<unknown> {
  if (!(path.startsWith('/api/') || path.startsWith('/news-api/')) || path.includes('..'))
    throw new ApiError(400, 'Ruta no permitida: debe empezar por /api/ o /news-api/.', 'unexpected');
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.', 'network');
  }
  if (!res.ok) throw new ApiError(res.status, `La ruta respondió con el error ${res.status}.`);
  try {
    return await res.json();
  } catch {
    throw new ApiError(res.status, 'La respuesta no es JSON.', 'contract');
  }
}

export const portalApi = {
  config: () => call('/config', portalConfigSchema),
  saveDraft: (version: number, draft: UiConfig) =>
    call('/config/draft', portalConfigSchema, { method: 'PUT', body: { version, draft } }),
  discardDraft: (version: number) =>
    call(`/config/draft?version=${encodeURIComponent(version)}`, portalConfigSchema, { method: 'DELETE' }),
  rollback: (version: number, to: number) =>
    call('/config/rollback', portalConfigSchema, { method: 'PUT', body: { version, to } }),
  publish: (version: number) =>
    call('/config/published', portalConfigSchema, { method: 'PUT', body: { version } }),
  audit: (params: AuditParams = {}) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') p.set(k, String(v));
    const s = p.toString();
    return call(`/audit${s ? `?${s}` : ''}`, auditSchema);
  },
  sources: () => call('/sources', sourcesSchema),
};
