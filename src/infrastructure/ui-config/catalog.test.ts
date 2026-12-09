import {
  CATALOG_OPTIONS,
  COMPONENTS,
  ENDPOINTS,
  FINDINGS,
  SOURCES,
  VIEWS,
  catalogStats,
  consumersOf,
} from '@/domain/ui-config/catalog';
import { resolveComponent, textKeysOf } from '@/domain/ui-config/ui-config';
import es from '@/i18n/locales/es';
import { ENDPOINT_SCHEMAS } from './endpoint-schemas';
import { schemaTree } from './schema-tree';
import { z } from 'zod';

const ids = (list: readonly { id: string }[]) => list.map((x) => x.id);

// Los componentes que el portal admin puede configurar: exactamente las claves de CATALOG_OPTIONS.
const CONFIGURABLE = [
  'home.hero',
  'home.indicators',
  'home.recent',
  'home.territory',
  'home.highlights',
  'products.hero',
  'products.chart',
  'products.criteria',
  'products.table',
  'relations.top',
  'relations.countryTable',
  'authors.table',
  'production.table',
  'groups.talent',
  'groups.trajectory',
  'group.lines',
  'project.team',
  'authors.hero',
  'authors.usbIndex',
  'authors.card',
  'author.hero',
  'author.aside',
  'author.indicators',
  'author.byYear',
  'author.typologies',
  'group.typologies',
  'groups.hero',
  'groups.list',
  'groups.cards',
  'group.header',
  'group.institutional',
  'group.indicators',
  'group.ods',
  'group.timeline',
  'group.members',
  'centers.hero',
  'centers.list',
  'center.institutional',
  'center.linesOds',
  'center.resolutions',
  'center.groups',
  'center.projects',
  'projects.hero',
  'projects.list',
  'project.hero',
  'project.framework',
  'project.gallery',
  'project.related',
  'products.activeFilters',
  'home.areas',
  'news.latest',
  'news.header',
  'news.body',
  'news.people',
  'news.share',
  'layout.contact',
  'layout.header',
];

describe('catálogo: integridad', () => {
  it.each([
    ['fuentes', SOURCES],
    ['endpoints', ENDPOINTS],
    ['vistas', VIEWS],
    ['componentes', COMPONENTS],
  ])('%s: ids únicos', (_name, list) => {
    expect(new Set(ids(list)).size).toBe(list.length);
  });

  it('cada endpoint referencia fuentes existentes y tiene esquema', () => {
    const sources = new Set(ids(SOURCES));
    for (const e of ENDPOINTS) {
      expect(e.sources.length, e.id).toBeGreaterThan(0);
      for (const s of e.sources) expect(sources.has(s), `${e.id} → fuente ${s}`).toBe(true);
      expect(ENDPOINT_SCHEMAS[e.id], `esquema de ${e.id}`).toBeDefined();
    }
    // Sin esquemas huérfanos de endpoints que ya no existen.
    expect(Object.keys(ENDPOINT_SCHEMAS).sort()).toEqual(ids(ENDPOINTS).slice().sort());
  });

  it('cada componente referencia vistas y endpoints existentes', () => {
    const views = new Set(ids(VIEWS));
    const endpoints = new Set(ids(ENDPOINTS));
    for (const c of COMPONENTS) {
      for (const v of c.views) expect(views.has(v), `${c.id} → vista ${v}`).toBe(true);
      for (const u of c.uses)
        expect(endpoints.has(u.endpoint), `${c.id} → endpoint ${u.endpoint}`).toBe(true);
      expect(c.file, c.id).toMatch(/^src\/.+\.tsx?$/);
    }
  });

  it('cada vista tiene al menos un componente (salvo los no montados, que no tienen vista)', () => {
    for (const v of VIEWS) {
      expect(
        COMPONENTS.some((c) => c.views.includes(v.id)),
        v.id,
      ).toBe(true);
    }
  });

  it('los hallazgos tienen texto y referencias', () => {
    expect(FINDINGS.length).toBeGreaterThan(0);
    for (const f of FINDINGS) {
      expect(f.text.length).toBeGreaterThan(10);
      expect(f.refs.length).toBeGreaterThan(0);
    }
  });

  it('los textos administrables (prefijos i18n) existen en el catálogo es', () => {
    const keys = [...textKeysOf(es as unknown as Record<string, unknown>)];
    for (const c of COMPONENTS) {
      for (const prefix of c.texts ?? []) {
        const found = keys.some(
          (k) => k === prefix || k.startsWith(`${prefix}.`) || k.startsWith(`${prefix}_`),
        );
        expect(found, `${c.id} → ${prefix}`).toBe(true);
      }
    }
  });
});

describe('catálogo ↔ contratos Zod', () => {
  it('cada propiedad usada existe en el esquema de su endpoint (renombrar una propiedad rompe esta prueba)', () => {
    const trees = new Map<string, Set<string>>();
    for (const [id, schema] of Object.entries(ENDPOINT_SCHEMAS)) {
      trees.set(id, new Set(schemaTree(schema).map((n) => n.path)));
    }
    const missing: string[] = [];
    for (const c of COMPONENTS) {
      for (const u of c.uses) {
        if (!trees.get(u.endpoint)?.has(u.path)) missing.push(`${c.id}: ${u.endpoint} → ${u.path}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('un contrato distinto al declarado hace fallar la correspondencia', () => {
    const tree = new Set(schemaTree(ENDPOINT_SCHEMAS['/api/groups']!).map((n) => n.path));
    expect(tree.has('[].category')).toBe(true);
    expect(tree.has('[].categoria')).toBe(false);
  });
});

describe('schemaTree', () => {
  it('usa la notación del catálogo y marca opcional y nulo', () => {
    const schema = z.object({
      total: z.number(),
      items: z.array(
        z.object({ name: z.string(), score: z.number().nullable(), note: z.string().optional() }),
      ),
      byKey: z.record(z.string(), z.number()),
      child: z.object({ id: z.number() }).nullable(),
    });
    const tree = Object.fromEntries(schemaTree(schema).map((n) => [n.path, n]));
    expect(tree['total']).toMatchObject({ type: 'number', optional: false, nullable: false });
    expect(tree['items']).toMatchObject({ type: 'array' });
    expect(tree['items[]']).toMatchObject({ type: 'object' });
    expect(tree['items[].score']).toMatchObject({ type: 'number', nullable: true });
    expect(tree['items[].note']).toMatchObject({ optional: true });
    expect(tree['byKey']).toMatchObject({ type: 'record' });
    expect(tree['child']).toMatchObject({ type: 'object', nullable: true });
    expect(tree['child.id']).toBeDefined();
  });

  it('la raíz array es "[]" y respeta defaults como opcionales', () => {
    const tree = schemaTree(z.array(z.object({ id: z.number(), tags: z.array(z.string()).default([]) })));
    expect(tree.map((n) => n.path)).toEqual(['[]', '[].id', '[].tags', '[].tags[]']);
    expect(tree.find((n) => n.path === '[].tags')?.optional).toBe(true);
  });

  it('no falla con transform/preprocess (unrepresentable → any)', () => {
    const tree = schemaTree(z.object({ n: z.string().transform((s) => s.length) }));
    expect(tree.map((n) => n.path)).toContain('n');
  });
});

describe('opciones configurables', () => {
  it('CATALOG_OPTIONS contiene exactamente los componentes configurables', () => {
    expect(Object.keys(CATALOG_OPTIONS).sort()).toEqual([...CONFIGURABLE].sort());
    for (const id of CONFIGURABLE) {
      expect(ids(COMPONENTS), id).toContain(id);
    }
  });

  it.each(CONFIGURABLE)(
    '%s: opciones coherentes y resolveComponent devuelve los valores originales',
    (id) => {
      const o = CATALOG_OPTIONS[id]!;
      if (o.items) {
        const { all, defaults, required = [] } = o.items;
        expect(new Set(all).size).toBe(all.length);
        for (const d of defaults) expect(all, `${id} defaults ⊆ all`).toContain(d);
        for (const r of required) expect(defaults, `${id} required ⊆ defaults`).toContain(r);
      }
      if (o.limit) {
        expect(o.limit.min).toBeLessThanOrEqual(o.limit.default);
        expect(o.limit.default).toBeLessThanOrEqual(o.limit.max);
      }
      const resolved = resolveComponent(o);
      expect(resolved.visible).toBe(true);
      expect(resolved.items).toEqual(o.items ? [...o.items.defaults] : []);
      expect(resolved.limit).toBe(o.limit?.default);
    },
  );

  it('los componentes sin opciones no están en CATALOG_OPTIONS', () => {
    for (const c of COMPONENTS.filter((x) => !CONFIGURABLE.includes(x.id))) {
      expect(c.options, c.id).toEqual({});
    }
  });
});

describe('consumersOf y catalogStats', () => {
  it('consumersOf acepta la propiedad, un prefijo o un hijo', () => {
    const exact = consumersOf('/api/publications', 'items[].title').map((c) => c.id);
    expect(exact).toEqual(expect.arrayContaining(['home.recent', 'products.table']));
    // Prefijo: el nodo padre encuentra a quien usa el hijo.
    expect(consumersOf('/api/investigators', 'items[].ranking').map((c) => c.id)).toContain('authors.table');
    // Hijo: una propiedad más profunda encuentra a quien usa el padre.
    expect(consumersOf('/api/relations/countries', 'countries[].iso2.x').map((c) => c.id)).toContain(
      'home.indicators',
    );
    // Otra propiedad del mismo endpoint no coincide.
    expect(consumersOf('/api/publications', 'items[].titl')).toEqual([]);
    expect(consumersOf('/api/relations/by-year', '[]')).toEqual([]);
  });

  it('catalogStats cuenta lo que hay', () => {
    const s = catalogStats();
    expect(s.sources).toBe(SOURCES.length);
    expect(s.endpoints).toBe(ENDPOINTS.length);
    expect(s.views).toBe(VIEWS.length);
    expect(s.components).toBe(COMPONENTS.length);
    expect(s.configurable).toBe(CONFIGURABLE.length);
    expect(s.staticComponents).toBe(COMPONENTS.filter((c) => c.uses.length === 0).length);
    const distinct = new Set(COMPONENTS.flatMap((c) => c.uses.map((u) => `${u.endpoint}|${u.path}`)));
    expect(s.properties).toBe(distinct.size);
  });
});
