const TTL_MS = 10 * 60 * 1000;

export interface SourceHealth {
  lastOkAt: string | null;
  lastErrorAt: string | null;
  lastError: string | null;
  lastMs: number | null;
  okCount: number;
  errorCount: number;
}

/**
 * Salud de las fuentes con nombre (`'metrik:groups'`…): última carga correcta o fallida, duración y contadores.
 * ponytail: métrica en memoria por instancia (en Vercel cada instancia tiene la suya) y compartida por todos los
 * contextos del proceso; si hiciera falta aislarla, pasarla por `createApiContext`.
 */
export const sourceHealth = new Map<string, SourceHealth>();

function record(name: string, started: number, error?: unknown) {
  const h = sourceHealth.get(name) ?? {
    lastOkAt: null,
    lastErrorAt: null,
    lastError: null,
    lastMs: null,
    okCount: 0,
    errorCount: 0,
  };
  const at = new Date().toISOString();
  h.lastMs = Date.now() - started;
  if (error === undefined) {
    h.lastOkAt = at;
    h.okCount++;
  } else {
    h.lastErrorAt = at;
    h.lastError = (error instanceof Error ? error.message : String(error)).slice(0, 300);
    h.errorCount++;
  }
  sourceHealth.set(name, h);
}

/**
 * Caché con respaldo: si la fuente falla, se sirve la última copia buena.
 * Con `name`, cada carga se registra en `sourceHealth`.
 * ponytail: en memoria de un solo proceso; basta para ~600 investigadores y ~50 grupos.
 */
export function cached<T>(load: () => Promise<T>, name?: string) {
  let entry: { at: number; data: T } | null = null;
  const get = async (): Promise<T> => {
    if (entry && Date.now() - entry.at < TTL_MS) return entry.data;
    const started = Date.now();
    try {
      entry = { at: Date.now(), data: await load() };
      if (name) record(name, started);
    } catch (err) {
      if (name) record(name, started, err);
      if (!entry) throw err;
    }
    return entry.data;
  };
  /** Tras escribir en Metri-K: la próxima lectura va a la fuente. */
  return Object.assign(get, { reset: () => void (entry = null) });
}

export type Cached<T> = ReturnType<typeof cached<T>>;

/**
 * Una caché por clave (persona, grupo, año…), creada al primer uso. Con `max`, al pasarlo se descarta la
 * entrada más antigua (orden de inserción). Con `name`, todas las claves suman en la misma fuente.
 */
export function cachedByKey<K, T>(load: (key: K) => Promise<T>, max?: number, name?: string) {
  const entries = new Map<K, Cached<T>>();
  return (key: K): Promise<T> => {
    let entry = entries.get(key);
    if (!entry) {
      entry = cached(() => load(key), name);
      entries.set(key, entry);
      if (max !== undefined && entries.size > max) entries.delete(entries.keys().next().value!);
    }
    return entry();
  };
}
