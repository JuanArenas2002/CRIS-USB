import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CATALOG_OPTIONS,
  COMPONENTS,
  type CatalogComponent,
  type ComponentKind,
  type Finding,
} from '@/domain/ui-config/catalog';
import { ApiError } from '@/infrastructure/http/api-client';
import { errorText } from '@/infrastructure/news/news-http';
import {
  PortalApiError,
  portalApi,
  type AuditParams,
  type PortalConfig,
  type SourcesStatus,
} from '@/infrastructure/ui-config/ui-config-api';

export const PORTAL_ROOT = '/admin/portal';

/** Texto de error del portal: 401 y 403 con mensaje propio, el resto muestra el `detail` del backend. */
export function portalErrorText(err: unknown): string {
  if (err instanceof ApiError && err.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (err instanceof ApiError && err.status === 403)
    return 'Tu cuenta no tiene permiso para ver esta sección del portal.';
  return errorText(err);
}

export type Health = 'ok' | 'error' | 'none';
export const HEALTH_LABEL: Record<Health, string> = {
  ok: 'Disponible',
  error: 'Con errores',
  none: 'Sin datos aún',
};
export const HEALTH_TONE = { ok: 'ok', error: 'error', none: 'neutral' } as const;

type Stat = SourcesStatus['sources'][string];

/** Disponible si el último acierto es posterior al último error; sin registros, «sin datos». */
export function healthOf(lastOkAt: string | null, lastErrorAt: string | null): Health {
  if (!lastOkAt && !lastErrorAt) return 'none';
  if (!lastErrorAt) return 'ok';
  if (!lastOkAt) return 'error';
  return Date.parse(lastOkAt) > Date.parse(lastErrorAt) ? 'ok' : 'error';
}

const latest = (a: string | null, b: string | null) =>
  a && b ? (Date.parse(a) >= Date.parse(b) ? a : b) : (a ?? b);

export interface SourceHealth {
  health: Health;
  lastOkAt: string | null;
  lastErrorAt: string | null;
  resources: { resource: string; stat: Stat }[];
}

/** Agrupa las claves '<fuente>:<recurso>' por fuente y resume su estado. */
export function groupBySource(sources: SourcesStatus['sources'] | undefined): Map<string, SourceHealth> {
  const out = new Map<string, SourceHealth>();
  for (const [key, stat] of Object.entries(sources ?? {})) {
    const i = key.indexOf(':');
    const id = i < 0 ? key : key.slice(0, i);
    const resource = i < 0 ? key : key.slice(i + 1);
    const cur = out.get(id) ?? { health: 'none' as Health, lastOkAt: null, lastErrorAt: null, resources: [] };
    cur.lastOkAt = latest(cur.lastOkAt, stat.lastOkAt);
    cur.lastErrorAt = latest(cur.lastErrorAt, stat.lastErrorAt);
    cur.resources.push({ resource, stat });
    out.set(id, cur);
  }
  for (const s of out.values()) s.health = healthOf(s.lastOkAt, s.lastErrorAt);
  return out;
}

export const FINDING_LABEL: Record<Finding['kind'], string> = {
  'unused-endpoint': 'Endpoints o propiedades sin uso',
  'unused-component': 'Componentes sin montar',
  duplicate: 'Código duplicado',
  inconsistency: 'Inconsistencias',
  hardcoded: 'Valores fijos en el código',
  'n-plus-one': 'Peticiones repetidas (N+1)',
};

/** Objetivo de un cambio en lenguaje legible: 'component:x' → nombre del componente; 'text:es:ns:a.b' → «Texto (es) ns:a.b». */
export function targetLabel(target: string): string {
  if (target.startsWith('component:')) {
    const id = target.slice('component:'.length);
    return COMPONENTS.find((c) => c.id === id)?.name ?? id;
  }
  if (target.startsWith('text:')) {
    const [, lang, ...key] = target.split(':');
    return `Texto (${lang}) ${key.join(':')}`;
  }
  return target;
}

/** Claves de consulta del portal administrativo (todas cuelgan de ['portal']). */
export const PORTAL_KEYS = {
  all: ['portal'] as const,
  config: ['portal', 'config'] as const,
  sources: ['portal', 'sources'] as const,
  audit: ['portal', 'audit'] as const,
};

export const usePortalConfig = () =>
  useQuery({ queryKey: PORTAL_KEYS.config, queryFn: portalApi.config, retry: false });

export const useSources = () =>
  useQuery({ queryKey: PORTAL_KEYS.sources, queryFn: portalApi.sources, retry: false });

export const useAudit = (params: AuditParams) =>
  useQuery({
    queryKey: [...PORTAL_KEYS.audit, params],
    queryFn: () => portalApi.audit(params),
    placeholderData: keepPreviousData,
    retry: false,
  });

/** Minúsculas sin tildes: búsquedas tolerantes. */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export const KIND_LABEL: Record<ComponentKind, string> = {
  table: 'Tabla',
  chart: 'Gráfico',
  indicator: 'Indicador',
  card: 'Tarjeta',
  list: 'Lista',
  section: 'Sección',
  text: 'Texto',
};

export const isConfigurable = (c: CatalogComponent) => c.id in CATALOG_OPTIONS;

/** Etiquetas legibles de las claves de columnas, métricas y series conocidas; el resto muestra la clave. */
const ITEM_LABEL: Record<string, string> = {
  rank: 'Posición',
  score: 'Puntaje',
  title: 'Título',
  year: 'Año',
  type: 'Tipo',
  subtype: 'Subtipo',
  journal: 'Revista',
  citations: 'Citas',
  language: 'Idioma',
  openAccess: 'Acceso abierto',
  international: 'Internacional',
  correspondence: 'Autor de correspondencia',
  link: 'Enlace',
  total: 'Total',
  q1: 'Q1',
  oa: 'Acceso abierto (OA)',
  cites: 'Citas',
  hIndex: 'Índice h',
  usbIndex: 'Índice Unisimón',
  researcher: 'Investigador',
  group: 'Grupo',
  category: 'Categoría',
  projects: 'Proyectos',
  groups: 'Grupos',
  products: 'Productos',
  publications: 'Publicaciones',
  relations: 'Relaciones',
  seniorEmeritus: 'Sénior y emérito',
  associate: 'Asociados',
  junior: 'Junior',
  usbMeter: 'Medidor del índice',
  centers: 'Centros',
  identifiers: 'Identificadores',
  degree: 'Formación',
  mainGroup: 'Grupo principal',
  centerMedal: 'Medalla del centro',
  profiles: 'Perfiles académicos',
  ods: 'ODS',
  gnc: 'Generación de nuevo conocimiento',
  dti: 'Desarrollo tecnológico e innovación',
  asc: 'Apropiación social del conocimiento',
  frh: 'Formación de recurso humano',
  active: 'Activos',
  a1: 'Categoría A1',
  a: 'Categoría A',
  bc: 'Categorías B y C',
  leader: 'Líder',
  lines: 'Líneas',
  founded: 'Año de fundación',
  city: 'Ciudad',
  gruplac: 'Enlace GrupLAC',
  pdf: 'Descargar PDF',
  code: 'Código',
  status: 'Estado',
  currentClass: 'Clasificación vigente',
  convocation: 'Convocatoria',
  endorser: 'Avalado por',
  campus: 'Sede',
  members: 'Integrantes',
  trajectory: 'Trayectoria',
  metrics: 'Métricas',
  affiliation: 'Afiliación',
  profileLink: 'Enlace al perfil',
  campuses: 'Sedes',
  director: 'Director',
  acronym: 'Sigla',
  createdAt: 'Fecha de creación',
  website: 'Sitio web',
  department: 'Departamento',
  dane: 'Código DANE',
  date: 'Fecha',
  description: 'Descripción',
  photo: 'Foto',
  team: 'Equipo',
  center: 'Centro',
  running: 'En ejecución',
  territory: 'Territorio',
  news: 'Noticias',
  iraka: 'Iraka',
  global: 'Unisimon Global',
  contact: 'Botón de contacto',
  languageSelector: 'Selector de idioma',
  area: 'Área',
  period: 'Periodo',
  progress: 'Avance',
  funder: 'Entidad financiadora',
  resources: 'Recursos movilizados',
  objective: 'Objetivo',
  problem: 'Problema',
  solution: 'Solución',
  beneficiaries: 'Beneficiarios',
  results: 'Resultados',
  evidence: 'Evidencias',
  allies: 'Aliados',
  authors: 'Investigadores',
  image: 'Imagen',
  summary: 'Resumen',
  categories: 'Categorías',
  publisher: 'Publicado por',
  readingTime: 'Tiempo de lectura',
  media: 'Multimedia',
  tags: 'Etiquetas',
  role: 'Rol',
  orcid: 'ORCID',
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  email: 'Correo',
  centerEmail: 'Correo del centro',
  directorEmail: 'Correo del director',
  copy: 'Copiar enlace',
};
export const itemLabel = (key: string) => ITEM_LABEL[key] ?? key;

export const canDo = (config: PortalConfig | undefined, code: string) =>
  config?.user.permissions.includes(code) ?? false;

export interface WriteStatus {
  kind: 'idle' | 'busy' | 'ok' | 'error';
  text?: string;
  errors?: string[];
}

/**
 * Escritura sobre la config del portal (borrador, publicar, descartar, restaurar). Toma la versión vigente de la
 * caché al ejecutar; guarda la respuesta como nueva config. 409 = otra persona guardó antes: recarga y avisa;
 * 400 = config inválida: expone cada error.
 */
export function usePortalWrite() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<WriteStatus>({ kind: 'idle' });
  const run = async (
    write: (current: PortalConfig) => Promise<PortalConfig>,
    ok: string,
  ): Promise<PortalConfig | undefined> => {
    const current = qc.getQueryData<PortalConfig>(PORTAL_KEYS.config);
    if (!current) return undefined;
    setStatus({ kind: 'busy' });
    try {
      const next = await write(current);
      qc.setQueryData(PORTAL_KEYS.config, next);
      qc.invalidateQueries({ queryKey: PORTAL_KEYS.audit });
      setStatus({ kind: 'ok', text: ok });
      return next;
    } catch (err) {
      if (err instanceof PortalApiError && err.status === 409) {
        qc.invalidateQueries({ queryKey: PORTAL_KEYS.config });
        setStatus({
          kind: 'error',
          text: 'Otra persona guardó cambios antes que tú. Se recargó la configuración; revisa y vuelve a intentarlo.',
        });
      } else if (err instanceof PortalApiError && err.status === 400 && err.errors.length > 0) {
        setStatus({ kind: 'error', text: 'La configuración no es válida:', errors: err.errors });
      } else setStatus({ kind: 'error', text: portalErrorText(err) });
      return undefined;
    }
  };
  return { status, busy: status.kind === 'busy', run, clear: () => setStatus({ kind: 'idle' }) };
}

/** Guarda el borrador completo: `edit` recibe el borrador vigente y devuelve el nuevo. */
export function useSaveDraft() {
  const w = usePortalWrite();
  return {
    ...w,
    save: (
      edit: (draft: PortalConfig['draft']) => PortalConfig['draft'],
      ok = 'Cambios guardados en el borrador.',
    ) => w.run((c) => portalApi.saveDraft(c.version, edit(c.draft)), ok),
  };
}
