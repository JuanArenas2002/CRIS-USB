// Modelo puro de la configuración de UI (sin React ni Node): lo comparten el BFF y el frontend.
// Solo imports relativos con extensión o paquetes npm: el BFF lo carga con Node puro.

export const LANGS = ['es', 'en', 'pt'] as const;
export type Lang = (typeof LANGS)[number];

/** Lo que el admin puede fijar para un componente. Ausente = comportamiento original. */
export interface ComponentConfig {
  visible?: boolean;
  items?: string[];
  limit?: number;
}
/** texts: por idioma, clave i18n con formato 'namespace:ruta.con.puntos' → texto. */
export interface UiConfig {
  components: Record<string, ComponentConfig>;
  texts: Partial<Record<Lang, Record<string, string>>>;
}
export const EMPTY_CONFIG: UiConfig = { components: {}, texts: {} };

/** Lo que el catálogo declara que se puede configurar de un componente (y sus valores originales). */
export interface ComponentOptions {
  /** true si se puede ocultar (por defecto siempre visible). */
  hideable?: boolean;
  /** Ítems ordenables/ocultables (columnas, métricas, series). defaults = orden y selección originales. */
  items?: {
    all: readonly string[];
    defaults: readonly string[];
    required?: readonly string[];
    /** true = solo mostrar/ocultar: el orden lo fija el código (el de `all`) y puede quedar vacío. */
    fixed?: boolean;
  };
  /** Límite numérico (tamaño de página, top N). default = valor original del código. */
  limit?: { min: number; max: number; default: number };
}
export interface ResolvedComponent {
  visible: boolean;
  items: string[];
  limit: number | undefined;
}

export const MAX_HISTORY = 20;
export const MAX_AUDIT = 1000;
export const MAX_TEXT_LENGTH = 2000;
export const MAX_TEXTS_PER_LANG = 3000;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** Combina opciones del catálogo y config publicada. Sin config → valores originales exactos. */
export function resolveComponent(
  options: ComponentOptions | undefined,
  config?: ComponentConfig,
): ResolvedComponent {
  const visible = options?.hideable && typeof config?.visible === 'boolean' ? config.visible : true;

  let items: string[] = [];
  if (options?.items) {
    const { all, defaults, required = [], fixed } = options.items;
    const chosen = [...new Set((config?.items ?? []).filter((i) => all.includes(i)))];
    if (fixed && Array.isArray(config?.items)) items = all.filter((k) => chosen.includes(k) || required.includes(k));
    else items = chosen.length > 0 ? chosen : [...defaults];
    for (const req of required) {
      if (items.includes(req)) continue;
      const at = defaults.indexOf(req);
      items.splice(at >= 0 ? Math.min(at, items.length) : items.length, 0, req);
    }
  }

  let limit: number | undefined;
  if (options?.limit) {
    const { min, max, default: def } = options.limit;
    const raw = config?.limit;
    limit = typeof raw === 'number' && Number.isInteger(raw) ? Math.min(max, Math.max(min, raw)) : def;
  }
  return { visible, items, limit };
}

export type ValidationResult = { ok: true; value: UiConfig } | { ok: false; errors: string[] };

function validateComponent(
  id: string,
  raw: unknown,
  options: ComponentOptions,
  errors: string[],
): ComponentConfig | null {
  if (!isObject(raw)) {
    errors.push(`${id}: la configuración debe ser un objeto`);
    return null;
  }
  const out: ComponentConfig = {};
  for (const key of Object.keys(raw)) {
    const value = raw[key];
    if (key === 'visible') {
      if (!options.hideable) errors.push(`${id}: no se puede ocultar`);
      else if (typeof value !== 'boolean') errors.push(`${id}: visible debe ser booleano`);
      else out.visible = value;
    } else if (key === 'items') {
      if (!options.items) {
        errors.push(`${id}: no admite ítems`);
      } else if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
        errors.push(`${id}: items debe ser una lista de textos`);
      } else {
        const list = value as string[];
        const before = errors.length;
        if (list.length === 0 && !options.items.fixed) errors.push(`${id}: items no puede estar vacío`);
        const seen = new Set<string>();
        for (const item of list) {
          if (!options.items.all.includes(item)) errors.push(`${id}: columna no permitida «${item}»`);
          else if (seen.has(item)) errors.push(`${id}: columna duplicada «${item}»`);
          seen.add(item);
        }
        if (list.length > 0) {
          for (const req of options.items.required ?? []) {
            if (!seen.has(req)) errors.push(`${id}: falta la columna obligatoria «${req}»`);
          }
        }
        if (errors.length === before) out.items = list;
      }
    } else if (key === 'limit') {
      if (!options.limit) {
        errors.push(`${id}: no admite límite`);
      } else if (typeof value !== 'number' || !Number.isInteger(value)) {
        errors.push(`${id}: limit debe ser un entero`);
      } else if (value < options.limit.min || value > options.limit.max) {
        errors.push(`${id}: limit fuera de rango (${options.limit.min}–${options.limit.max})`);
      } else out.limit = value;
    } else {
      errors.push(`${id}: campo no permitido «${key}»`);
    }
  }
  return out;
}

/** Valida una UiConfig cruda (del cuerpo HTTP o del almacén) contra el catálogo y las claves de texto existentes. */
export function validateConfig(
  raw: unknown,
  catalog: Readonly<Record<string, ComponentOptions>>,
  textKeys: ReadonlySet<string>,
): ValidationResult {
  if (!isObject(raw)) return { ok: false, errors: ['La configuración debe ser un objeto'] };
  const errors: string[] = [];
  for (const key of Object.keys(raw)) {
    if (key !== 'components' && key !== 'texts') errors.push(`Campo no permitido: ${key}`);
  }
  if (!isObject(raw.components)) errors.push('Falta «components» o no es un objeto');
  if (!isObject(raw.texts)) errors.push('Falta «texts» o no es un objeto');
  if (!isObject(raw.components) || !isObject(raw.texts)) return { ok: false, errors };

  const components: Record<string, ComponentConfig> = {};
  for (const [id, cfg] of Object.entries(raw.components)) {
    if (!has(catalog, id)) {
      errors.push(`Componente desconocido: ${id}`);
      continue;
    }
    const clean = validateComponent(id, cfg, catalog[id] as ComponentOptions, errors);
    // Una config vacía equivale a no configurar: se elimina.
    if (clean && Object.keys(clean).length > 0) components[id] = clean;
  }

  const texts: Partial<Record<Lang, Record<string, string>>> = {};
  for (const [lang, map] of Object.entries(raw.texts)) {
    if (!(LANGS as readonly string[]).includes(lang)) {
      errors.push(`Idioma no permitido: ${lang}`);
      continue;
    }
    if (!isObject(map)) {
      errors.push(`texts.${lang}: debe ser un objeto`);
      continue;
    }
    const entries = Object.entries(map);
    if (entries.length > MAX_TEXTS_PER_LANG) {
      errors.push(`texts.${lang}: máximo ${MAX_TEXTS_PER_LANG} textos`);
      continue;
    }
    const clean: Record<string, string> = {};
    for (const [key, value] of entries) {
      if (!textKeys.has(key)) errors.push(`texts.${lang}: clave de texto desconocida «${key}»`);
      else if (typeof value !== 'string') errors.push(`texts.${lang}.${key}: debe ser texto`);
      else if (value.trim() === '') errors.push(`texts.${lang}.${key}: el texto no puede estar vacío`);
      else if (value.trim().length > MAX_TEXT_LENGTH)
        errors.push(`texts.${lang}.${key}: supera ${MAX_TEXT_LENGTH} caracteres`);
      else clean[key] = value.trim();
    }
    if (Object.keys(clean).length > 0) texts[lang as Lang] = clean;
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { components, texts } };
}

export type AuditAction = 'draft.update' | 'draft.discard' | 'draft.rollback' | 'publish';
export interface Actor {
  id: number;
  name: string;
}
export interface AuditEntry {
  at: string;
  actor: Actor;
  action: AuditAction;
  target: string;
  before: unknown;
  after: unknown;
}
export interface PublishedVersion {
  version: number;
  publishedAt: string;
  publishedBy: string;
  config: UiConfig;
}
export interface ConfigDocument {
  /** Sube en cada escritura: control de concurrencia optimista. */
  version: number;
  draft: UiConfig;
  published: UiConfig;
  publishedAt: string | null;
  publishedBy: string | null;
  /** Publicaciones, la más reciente primero (máx. 20). */
  history: PublishedVersion[];
  /** Más reciente primero (máx. 1000). */
  audit: AuditEntry[];
}
export const EMPTY_DOCUMENT: ConfigDocument = {
  version: 0,
  draft: EMPTY_CONFIG,
  published: EMPTY_CONFIG,
  publishedAt: null,
  publishedBy: null,
  history: [],
  audit: [],
};

function isConfigShape(v: unknown): v is UiConfig {
  if (!isObject(v) || !isObject(v.components) || !isObject(v.texts)) return false;
  if (!Object.values(v.components).every(isObject)) return false;
  return Object.values(v.texts).every(
    (m) => isObject(m) && Object.values(m).every((t) => typeof t === 'string'),
  );
}
const isActor = (v: unknown): v is Actor =>
  isObject(v) && typeof v.id === 'number' && typeof v.name === 'string';
const isAuditEntry = (v: unknown): v is AuditEntry =>
  isObject(v) &&
  typeof v.at === 'string' &&
  isActor(v.actor) &&
  typeof v.action === 'string' &&
  typeof v.target === 'string';
const isVersion = (v: unknown): v is PublishedVersion =>
  isObject(v) &&
  typeof v.version === 'number' &&
  typeof v.publishedAt === 'string' &&
  typeof v.publishedBy === 'string' &&
  isConfigShape(v.config);

/** Lectura tolerante del almacén: cualquier cosa inválida → EMPTY_DOCUMENT (nunca lanza). No revalida contra el catálogo. */
export function parseDocument(raw: unknown): ConfigDocument {
  try {
    if (!isObject(raw)) return EMPTY_DOCUMENT;
    const { version, draft, published, publishedAt, publishedBy, history, audit } = raw;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) return EMPTY_DOCUMENT;
    if (!isConfigShape(draft) || !isConfigShape(published)) return EMPTY_DOCUMENT;
    if (publishedAt !== null && typeof publishedAt !== 'string') return EMPTY_DOCUMENT;
    if (publishedBy !== null && typeof publishedBy !== 'string') return EMPTY_DOCUMENT;
    if (!Array.isArray(history) || !history.every(isVersion)) return EMPTY_DOCUMENT;
    if (!Array.isArray(audit) || !audit.every(isAuditEntry)) return EMPTY_DOCUMENT;
    return {
      version,
      draft,
      published,
      publishedAt,
      publishedBy,
      history: history.slice(0, MAX_HISTORY),
      audit: audit.slice(0, MAX_AUDIT),
    };
  } catch {
    return EMPTY_DOCUMENT;
  }
}

/** JSON con claves ordenadas: compara valores sin depender del orden de las propiedades. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (isObject(v)) {
    return `{${Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(v[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

function diffMaps<T>(
  prefix: string,
  a: Record<string, T>,
  b: Record<string, T>,
  out: { target: string; before: unknown; after: unknown }[],
) {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  for (const k of keys) {
    const before = has(a, k) ? a[k] : null;
    const after = has(b, k) ? b[k] : null;
    if (stable(before) !== stable(after)) out.push({ target: `${prefix}${k}`, before, after });
  }
}

/** Cambios entre dos configs: target 'component:<id>' o 'text:<lang>:<clave>'; before/after = valor o null si no existía. Orden estable. */
export function diffConfig(
  before: UiConfig,
  after: UiConfig,
): { target: string; before: unknown; after: unknown }[] {
  const out: { target: string; before: unknown; after: unknown }[] = [];
  diffMaps('component:', before.components, after.components, out);
  for (const lang of LANGS) {
    diffMaps(`text:${lang}:`, before.texts[lang] ?? {}, after.texts[lang] ?? {}, out);
  }
  return out;
}

// ponytail: history y audit se recortan por cantidad (las más antiguas se pierden); no hay archivo histórico.
function trim(doc: ConfigDocument): ConfigDocument {
  return { ...doc, history: doc.history.slice(0, MAX_HISTORY), audit: doc.audit.slice(0, MAX_AUDIT) };
}

// Transiciones puras (devuelven documento nuevo, no mutan). `now` es ISO string. Todas suben version en 1.
export function updateDraft(doc: ConfigDocument, draft: UiConfig, actor: Actor, now: string): ConfigDocument {
  const entries: AuditEntry[] = diffConfig(doc.draft, draft).map((c) => ({
    at: now,
    actor,
    action: 'draft.update',
    ...c,
  }));
  return trim({ ...doc, version: doc.version + 1, draft, audit: [...entries, ...doc.audit] });
}

export function discardDraft(doc: ConfigDocument, actor: Actor, now: string): ConfigDocument {
  const entry: AuditEntry = {
    at: now,
    actor,
    action: 'draft.discard',
    target: 'all',
    before: doc.draft,
    after: doc.published,
  };
  return trim({ ...doc, version: doc.version + 1, draft: doc.published, audit: [entry, ...doc.audit] });
}

export function rollbackDraft(
  doc: ConfigDocument,
  version: number,
  actor: Actor,
  now: string,
): ConfigDocument | null {
  const target = doc.history.find((h) => h.version === version);
  if (!target) return null;
  const entry: AuditEntry = {
    at: now,
    actor,
    action: 'draft.rollback',
    target: 'all',
    before: doc.draft,
    after: target.config,
  };
  return trim({ ...doc, version: doc.version + 1, draft: target.config, audit: [entry, ...doc.audit] });
}

export function publishDraft(doc: ConfigDocument, actor: Actor, now: string): ConfigDocument {
  const version = doc.version + 1;
  const targets = diffConfig(doc.published, doc.draft).map((c) => c.target);
  const entry: AuditEntry = {
    at: now,
    actor,
    action: 'publish',
    target: 'all',
    before: targets.length,
    after: targets,
  };
  return trim({
    ...doc,
    version,
    published: doc.draft,
    publishedAt: now,
    publishedBy: actor.name,
    history: [{ version, publishedAt: now, publishedBy: actor.name, config: doc.draft }, ...doc.history],
    audit: [entry, ...doc.audit],
  });
}

/** Claves hoja de un catálogo i18n anidado ({ns: {a: {b: 'x'}}}) → Set('ns:a.b'). */
export function textKeysOf(resources: Record<string, unknown>): Set<string> {
  const keys = new Set<string>();
  const walk = (node: unknown, ns: string, path: string[]) => {
    if (typeof node === 'string') keys.add(`${ns}:${path.join('.')}`);
    else if (isObject(node)) for (const [k, v] of Object.entries(node)) walk(v, ns, [...path, k]);
  };
  for (const [ns, tree] of Object.entries(resources)) {
    if (isObject(tree)) for (const [k, v] of Object.entries(tree)) walk(v, ns, [k]);
  }
  return keys;
}

const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);

/** Inverso para i18next.addResourceBundle: {'ns:a.b': 'x'} → { ns: { a: { b: 'x' } } }. */
export function nestTexts(flat: Record<string, string>): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [key, text] of Object.entries(flat)) {
    const sep = key.indexOf(':');
    if (sep <= 0) continue;
    const ns = key.slice(0, sep);
    const path = key.slice(sep + 1).split('.');
    if (UNSAFE.has(ns) || path.some((p) => p === '' || UNSAFE.has(p))) continue;
    let node = (out[ns] ??= {});
    for (const part of path.slice(0, -1)) {
      const next = node[part];
      node = isObject(next) ? next : (node[part] = {} as Record<string, unknown>);
    }
    node[path[path.length - 1] as string] = text;
  }
  return out;
}
