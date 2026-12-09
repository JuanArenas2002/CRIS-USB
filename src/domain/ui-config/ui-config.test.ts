import { describe, expect, it } from 'vitest';
import {
  EMPTY_CONFIG,
  EMPTY_DOCUMENT,
  diffConfig,
  discardDraft,
  nestTexts,
  parseDocument,
  publishDraft,
  resolveComponent,
  rollbackDraft,
  textKeysOf,
  updateDraft,
  validateConfig,
  type ComponentOptions,
  type UiConfig,
} from './ui-config.ts';

const actor = { id: 1, name: 'Admin' };
const NOW = '2026-01-01T00:00:00.000Z';

const tableOptions: ComponentOptions = {
  hideable: true,
  items: { all: ['a', 'b', 'c', 'd'], defaults: ['a', 'b', 'c'], required: ['a'] },
  limit: { min: 5, max: 50, default: 10 },
};
const switchOptions: ComponentOptions = {
  items: { all: ['a', 'b', 'c'], defaults: ['a', 'b', 'c'], required: [], fixed: true },
};
const catalog = {
  'products.table': tableOptions,
  'fixed.card': {} as ComponentOptions,
  'switch.card': switchOptions,
};
const textKeys = new Set(['common:title', 'common:nav.home']);
const cfg = (over: Partial<UiConfig> = {}): UiConfig => ({ components: {}, texts: {}, ...over });
const errorsOf = (raw: unknown) => {
  const r = validateConfig(raw, catalog, textKeys);
  return r.ok ? [] : r.errors;
};

describe('resolveComponent', () => {
  it('sin config devuelve los valores originales', () => {
    expect(resolveComponent(tableOptions)).toEqual({ visible: true, items: ['a', 'b', 'c'], limit: 10 });
    expect(resolveComponent(undefined)).toEqual({ visible: true, items: [], limit: undefined });
  });

  it('reinserta los required en su posición original', () => {
    const r = resolveComponent(tableOptions, { items: ['d', 'b'] });
    expect(r.items).toEqual(['a', 'd', 'b']);
  });

  it('filtra ítems desconocidos y duplicados; vacío vuelve a defaults', () => {
    expect(resolveComponent(tableOptions, { items: ['a', 'x', 'c', 'c'] }).items).toEqual(['a', 'c']);
    expect(resolveComponent(tableOptions, { items: ['x'] }).items).toEqual(['a', 'b', 'c']);
  });

  it('acota el límite', () => {
    expect(resolveComponent(tableOptions, { limit: 999 }).limit).toBe(50);
    expect(resolveComponent(tableOptions, { limit: 1 }).limit).toBe(5);
    expect(resolveComponent(tableOptions, { limit: 20 }).limit).toBe(20);
  });

  it('hideable false ignora visible:false', () => {
    expect(resolveComponent({}, { visible: false }).visible).toBe(true);
    expect(resolveComponent(tableOptions, { visible: false }).visible).toBe(false);
  });
});

describe('items fixed (solo mostrar/ocultar)', () => {
  const required: ComponentOptions = {
    items: { all: ['a', 'b', 'c'], defaults: ['a', 'b', 'c'], required: ['b'], fixed: true },
  };

  it('sin config devuelve los defaults', () => {
    expect(resolveComponent(switchOptions).items).toEqual(['a', 'b', 'c']);
    expect(resolveComponent(switchOptions, {}).items).toEqual(['a', 'b', 'c']);
  });

  it('una lista vacía se respeta y queda vacía', () => {
    expect(resolveComponent(switchOptions, { items: [] }).items).toEqual([]);
    expect(resolveComponent(switchOptions, { items: ['x'] }).items).toEqual([]);
  });

  it('el orden siempre sigue a all', () => {
    expect(resolveComponent(switchOptions, { items: ['c', 'a'] }).items).toEqual(['a', 'c']);
  });

  it('los required se respetan aunque no estén elegidos', () => {
    expect(resolveComponent(required, { items: [] }).items).toEqual(['b']);
    expect(resolveComponent(required, { items: ['c'] }).items).toEqual(['b', 'c']);
  });

  it('validateConfig acepta la lista vacía; sin fixed sigue siendo error', () => {
    expect(errorsOf(cfg({ components: { 'switch.card': { items: [] } } }))).toEqual([]);
    expect(errorsOf(cfg({ components: { 'switch.card': { items: ['a', 'a'] } } }))).toHaveLength(1);
    expect(errorsOf(cfg({ components: { 'switch.card': { items: ['z'] } } }))).toHaveLength(1);
    expect(errorsOf(cfg({ components: { 'products.table': { items: [] } } }))).toContain(
      'products.table: items no puede estar vacío',
    );
  });
});

describe('validateConfig', () => {
  it('acepta una config válida y la normaliza', () => {
    const r = validateConfig(
      {
        components: {
          'products.table': { visible: false, items: ['a', 'b'], limit: 20 },
          'fixed.card': {},
        },
        texts: { es: { 'common:title': '  Hola  ' } },
      },
      catalog,
      textKeys,
    );
    expect(r).toEqual({
      ok: true,
      value: {
        components: { 'products.table': { visible: false, items: ['a', 'b'], limit: 20 } },
        texts: { es: { 'common:title': 'Hola' } },
      },
    });
  });

  it('rechaza componente desconocido', () => {
    expect(errorsOf(cfg({ components: { x: {} } }))).toContain('Componente desconocido: x');
  });

  it('rechaza columna no permitida, duplicados, vacíos y required faltante', () => {
    const e = (items: unknown) => errorsOf(cfg({ components: { 'products.table': { items } as never } }));
    expect(e(['a', 'foo'])).toContain('products.table: columna no permitida «foo»');
    expect(e(['a', 'a'])).toHaveLength(1);
    expect(e([])).toContain('products.table: items no puede estar vacío');
    expect(e(['b'])).toContain('products.table: falta la columna obligatoria «a»');
  });

  it('rechaza limit fuera de rango o no entero, y opciones no declaradas', () => {
    const l = (limit: unknown) => errorsOf(cfg({ components: { 'products.table': { limit } as never } }));
    expect(l(4)).toHaveLength(1);
    expect(l(51)).toHaveLength(1);
    expect(l(7.5)).toHaveLength(1);
    expect(errorsOf(cfg({ components: { 'fixed.card': { visible: false } } }))).toHaveLength(1);
    expect(errorsOf(cfg({ components: { 'fixed.card': { limit: 5 } } }))).toHaveLength(1);
  });

  it('rechaza textos inválidos', () => {
    expect(errorsOf(cfg({ texts: { es: { 'no:existe': 'x' } } }))).toHaveLength(1);
    expect(errorsOf({ components: {}, texts: { fr: { 'common:title': 'x' } } })).toHaveLength(1);
    expect(errorsOf(cfg({ texts: { es: { 'common:title': '   ' } } }))).toHaveLength(1);
    expect(errorsOf(cfg({ texts: { es: { 'common:title': 'x'.repeat(2001) } } }))).toHaveLength(1);
  });

  it('rechaza más de 3000 textos por idioma', () => {
    const big = Object.fromEntries(Array.from({ length: 3001 }, (_, i) => [`common:k${i}`, 'x']));
    expect(errorsOf(cfg({ texts: { es: big } }))).toHaveLength(1);
  });

  it('rechaza campos extra y formas inválidas', () => {
    expect(errorsOf({ components: {}, texts: {}, extra: 1 })).toHaveLength(1);
    expect(errorsOf(cfg({ components: { 'products.table': { foo: 1 } as never } }))).toHaveLength(1);
    expect(errorsOf(null)).toHaveLength(1);
    expect(errorsOf({ components: {} })).toHaveLength(1);
  });
});

describe('parseDocument', () => {
  it('basura → EMPTY_DOCUMENT', () => {
    for (const raw of [
      null,
      5,
      'x',
      [],
      {},
      { ...EMPTY_DOCUMENT, version: -1 },
      { ...EMPTY_DOCUMENT, history: 3 },
    ]) {
      expect(parseDocument(raw)).toEqual(EMPTY_DOCUMENT);
    }
  });

  it('acepta un documento válido y recorta listas', () => {
    const doc = { ...EMPTY_DOCUMENT, version: 3 };
    expect(parseDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });
});

describe('diffConfig', () => {
  it('lista cambios con before/after null y orden estable', () => {
    const before = cfg({ components: { a: { limit: 1 } }, texts: { es: { 'c:x': 'v' } } });
    const after = cfg({ components: { b: { limit: 2 } }, texts: { es: { 'c:x': 'w' }, en: { 'c:y': 'z' } } });
    expect(diffConfig(before, after)).toEqual([
      { target: 'component:a', before: { limit: 1 }, after: null },
      { target: 'component:b', before: null, after: { limit: 2 } },
      { target: 'text:es:c:x', before: 'v', after: 'w' },
      { target: 'text:en:c:y', before: null, after: 'z' },
    ]);
    expect(diffConfig(before, before)).toEqual([]);
  });
});

describe('transiciones', () => {
  const draft = cfg({ components: { a: { limit: 5 } }, texts: { es: { 'c:x': 'v' } } });

  it('updateDraft audita por cambio y sube version sin mutar', () => {
    const next = updateDraft(EMPTY_DOCUMENT, draft, actor, NOW);
    expect(next.version).toBe(1);
    expect(next.draft).toBe(draft);
    expect(next.audit.map((a) => [a.action, a.target])).toEqual([
      ['draft.update', 'component:a'],
      ['draft.update', 'text:es:c:x'],
    ]);
    expect(EMPTY_DOCUMENT.version).toBe(0);
    expect(EMPTY_DOCUMENT.audit).toEqual([]);
  });

  it('publishDraft mueve draft a published y registra historial', () => {
    const doc = publishDraft(updateDraft(EMPTY_DOCUMENT, draft, actor, NOW), actor, NOW);
    expect(doc.version).toBe(2);
    expect(doc.published).toEqual(draft);
    expect(doc.publishedAt).toBe(NOW);
    expect(doc.publishedBy).toBe('Admin');
    expect(doc.history).toEqual([{ version: 2, publishedAt: NOW, publishedBy: 'Admin', config: draft }]);
    expect(doc.audit[0]).toMatchObject({
      action: 'publish',
      target: 'all',
      before: 2,
      after: ['component:a', 'text:es:c:x'],
    });
  });

  it('discardDraft vuelve a published', () => {
    const doc = discardDraft(updateDraft(EMPTY_DOCUMENT, draft, actor, NOW), actor, NOW);
    expect(doc.draft).toEqual(EMPTY_CONFIG);
    expect(doc.version).toBe(2);
    expect(doc.audit[0]).toMatchObject({ action: 'draft.discard', target: 'all' });
  });

  it('rollbackDraft restaura una versión o devuelve null', () => {
    const published = publishDraft(updateDraft(EMPTY_DOCUMENT, draft, actor, NOW), actor, NOW);
    const edited = updateDraft(published, EMPTY_CONFIG, actor, NOW);
    const back = rollbackDraft(edited, 2, actor, NOW);
    expect(back?.draft).toEqual(draft);
    expect(back?.audit[0]).toMatchObject({ action: 'draft.rollback' });
    expect(rollbackDraft(edited, 99, actor, NOW)).toBeNull();
  });

  it('recorta history a 20 y audit a 1000', () => {
    let doc = EMPTY_DOCUMENT;
    for (let i = 0; i < 25; i++) {
      doc = publishDraft(updateDraft(doc, cfg({ components: { a: { limit: i } } }), actor, NOW), actor, NOW);
    }
    expect(doc.history).toHaveLength(20);
    expect(doc.history[0]?.version).toBe(doc.version);

    const old = { at: 'old', actor, action: 'publish' as const, target: 'all', before: 0, after: [] };
    const filled = { ...EMPTY_DOCUMENT, audit: Array.from({ length: 1000 }, () => old) };
    const next = discardDraft(filled, actor, NOW);
    expect(next.audit).toHaveLength(1000);
    expect(next.audit[0]?.at).toBe(NOW);
  });
});

describe('textKeysOf / nestTexts', () => {
  const resources = { common: { title: 'T', nav: { home: 'H' } }, other: { x: 'X' } };

  it('extrae claves hoja', () => {
    expect(textKeysOf(resources)).toEqual(new Set(['common:title', 'common:nav.home', 'other:x']));
  });

  it('ida y vuelta', () => {
    const flat = { 'common:title': 'T', 'common:nav.home': 'H', 'other:x': 'X' };
    expect(nestTexts(flat)).toEqual(resources);
    expect(textKeysOf(nestTexts(flat))).toEqual(new Set(Object.keys(flat)));
  });

  it('ignora claves mal formadas o peligrosas', () => {
    expect(nestTexts({ sinnamespace: 'x', 'a:__proto__.x': 'y' })).toEqual({});
  });
});
