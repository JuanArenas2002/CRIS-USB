import {
  diffConfig,
  resolveComponent,
  type ComponentConfig,
  type ComponentOptions,
  type Lang,
  type UiConfig,
} from '@/domain/ui-config/ui-config';

// Ayudas puras para editar la UiConfig del borrador: nunca mutan y devuelven una config nueva.

/** Fija la entrada de un componente; una entrada vacía equivale a no configurar y se elimina. */
export function setComponent(config: UiConfig, id: string, value: ComponentConfig): UiConfig {
  const components = { ...config.components };
  if (Object.keys(value).length === 0) delete components[id];
  else components[id] = value;
  return { ...config, components };
}

/** Quita la entrada del componente (vuelve al comportamiento original del código). */
export const resetComponent = (config: UiConfig, id: string): UiConfig => setComponent(config, id, {});

/** Quita el reemplazo de una clave en un idioma; si el idioma queda sin textos, se elimina. */
export function removeText(config: UiConfig, lang: Lang, key: string): UiConfig {
  const map = { ...config.texts[lang] };
  delete map[key];
  const texts = { ...config.texts };
  if (Object.keys(map).length === 0) delete texts[lang];
  else texts[lang] = map;
  return { ...config, texts };
}

/** Fija el reemplazo de una clave; un texto vacío (o solo espacios) equivale a quitarlo. */
export function setText(config: UiConfig, lang: Lang, key: string, value: string): UiConfig {
  if (value.trim() === '') return removeText(config, lang, key);
  return { ...config, texts: { ...config.texts, [lang]: { ...config.texts[lang], [key]: value } } };
}

/** Mueve el elemento de `index` una posición (delta -1 sube, +1 baja); fuera de rango no cambia nada. */
export function moveItem<T>(list: readonly T[], index: number, delta: number): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const out = [...list];
  const [item] = out.splice(index, 1);
  out.splice(to, 0, item as T);
  return out;
}

/** Estado del editor de un componente: orden de todos los ítems, los marcados y el límite como texto. */
export interface EditorState {
  visible: boolean;
  order: string[];
  checked: string[];
  limit: string;
}

/** Estado inicial desde lo que tiene el borrador (o los valores originales si no hay entrada). */
export function editorFromConfig(options: ComponentOptions, config?: ComponentConfig): EditorState {
  const r = resolveComponent(options, config);
  const all = options.items?.all ?? [];
  return {
    visible: r.visible,
    // fixed: el orden lo fija el código (el de `all`).
    order: options.items?.fixed ? [...all] : [...r.items, ...all.filter((i) => !r.items.includes(i))],
    checked: r.items,
    limit: r.limit === undefined ? '' : String(r.limit),
  };
}

/** Marca o desmarca un ítem; los obligatorios no se pueden desmarcar. */
export function toggleChecked(state: EditorState, options: ComponentOptions, item: string): EditorState {
  const on = state.checked.includes(item);
  if (on && options.items?.required?.includes(item)) return state;
  return { ...state, checked: on ? state.checked.filter((i) => i !== item) : [...state.checked, item] };
}

/**
 * Configuración a guardar según el editor. Lo que coincide con el original se omite, de modo que sin cambios
 * reales la entrada queda vacía. Ítems en el orden de la lista; el límite inválido se omite.
 */
export function editorToConfig(options: ComponentOptions, state: EditorState): ComponentConfig {
  const out: ComponentConfig = {};
  if (options.hideable && !state.visible) out.visible = false;
  if (options.items) {
    const items = state.order.filter((i) => state.checked.includes(i));
    const same =
      items.length === options.items.defaults.length &&
      items.every((v, i) => v === options.items!.defaults[i]);
    if (!same) out.items = items;
  }
  if (options.limit) {
    const n = Number(state.limit);
    if (state.limit.trim() !== '' && Number.isInteger(n) && n !== options.limit.default) out.limit = n;
  }
  return out;
}

/** Problema del límite escrito en el editor (o null si es válido o el componente no tiene límite). */
export function limitProblem(options: ComponentOptions, text: string): string | null {
  if (!options.limit) return null;
  const n = Number(text);
  if (text.trim() === '' || !Number.isInteger(n)) return 'El límite debe ser un número entero.';
  if (n < options.limit.min || n > options.limit.max)
    return `El límite debe estar entre ${options.limit.min} y ${options.limit.max}.`;
  return null;
}

/** Ids de componentes cuya entrada difiere entre lo publicado y el borrador. */
export function changedComponentIds(published: UiConfig, draft: UiConfig): Set<string> {
  return new Set(
    diffConfig(published, draft)
      .filter((c) => c.target.startsWith('component:'))
      .map((c) => c.target.slice('component:'.length)),
  );
}

/** Variables {{x}} del texto original que el reemplazo omite (para avisar, sin bloquear). */
export function missingVariables(original: string, replacement: string): string[] {
  const vars = (s: string) => [...s.matchAll(/\{\{\s*([^{}\s]+)\s*\}\}/g)].map((m) => m[1] as string);
  const kept = new Set(vars(replacement));
  return [...new Set(vars(original))].filter((v) => !kept.has(v));
}

/** Catálogo i18n anidado → { 'ns:a.b': 'texto' } (mismas claves que textKeysOf). */
export function flattenTexts(resources: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (node: unknown, ns: string, path: string[]) => {
    if (typeof node === 'string') out[`${ns}:${path.join('.')}`] = node;
    else if (typeof node === 'object' && node !== null && !Array.isArray(node))
      for (const [k, v] of Object.entries(node)) walk(v, ns, [...path, k]);
  };
  for (const [ns, tree] of Object.entries(resources)) {
    if (typeof tree === 'object' && tree !== null)
      for (const [k, v] of Object.entries(tree)) walk(v, ns, [k]);
  }
  return out;
}
