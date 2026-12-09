import { describe, expect, test } from 'vitest';
import type { ComponentOptions, UiConfig } from '@/domain/ui-config/ui-config';
import {
  changedComponentIds,
  editorFromConfig,
  editorToConfig,
  flattenTexts,
  limitProblem,
  missingVariables,
  moveItem,
  removeText,
  resetComponent,
  setComponent,
  setText,
  toggleChecked,
} from './draft-edit';

const EMPTY: UiConfig = { components: {}, texts: {} };
const OPTIONS: ComponentOptions = {
  hideable: true,
  items: { all: ['a', 'b', 'c'], defaults: ['a', 'b', 'c'], required: ['a'] },
  limit: { min: 5, max: 50, default: 10 },
};

describe('setComponent / resetComponent', () => {
  test('fija la entrada sin mutar y una entrada vacía la elimina', () => {
    const next = setComponent(EMPTY, 'x', { visible: false });
    expect(next.components).toEqual({ x: { visible: false } });
    expect(EMPTY.components).toEqual({});
    expect(setComponent(next, 'x', {}).components).toEqual({});
  });
  test('resetComponent quita solo esa entrada', () => {
    const cfg = setComponent(setComponent(EMPTY, 'x', { limit: 20 }), 'y', { visible: false });
    expect(resetComponent(cfg, 'x').components).toEqual({ y: { visible: false } });
  });
});

describe('setText / removeText', () => {
  test('añade el reemplazo y conserva los demás idiomas', () => {
    const cfg = setText(setText(EMPTY, 'es', 'home:t', 'Hola'), 'en', 'home:t', 'Hi');
    expect(cfg.texts).toEqual({ es: { 'home:t': 'Hola' }, en: { 'home:t': 'Hi' } });
  });
  test('un texto vacío o en blanco quita el reemplazo y limpia el idioma', () => {
    const cfg = setText(EMPTY, 'es', 'home:t', 'Hola');
    expect(setText(cfg, 'es', 'home:t', '   ').texts).toEqual({});
    expect(removeText(cfg, 'es', 'home:t').texts).toEqual({});
    expect(removeText(cfg, 'en', 'otra').texts).toEqual({ es: { 'home:t': 'Hola' } });
  });
});

test('moveItem sube, baja y no se sale de los límites', () => {
  expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
  expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
  expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
});

describe('editor', () => {
  test('sin entrada parte de los valores originales', () => {
    expect(editorFromConfig(OPTIONS)).toEqual({
      visible: true,
      order: ['a', 'b', 'c'],
      checked: ['a', 'b', 'c'],
      limit: '10',
    });
  });
  test('con entrada, los marcados van primero y los no marcados al final', () => {
    const s = editorFromConfig(OPTIONS, { items: ['c', 'a'], visible: false, limit: 20 });
    expect(s).toEqual({ visible: false, order: ['c', 'a', 'b'], checked: ['c', 'a'], limit: '20' });
  });
  test('los obligatorios no se desmarcan; los demás sí', () => {
    const s = editorFromConfig(OPTIONS);
    expect(toggleChecked(s, OPTIONS, 'a')).toBe(s);
    expect(toggleChecked(s, OPTIONS, 'b').checked).toEqual(['a', 'c']);
  });
  test('sin cambios reales la config es vacía; con cambios solo lleva lo distinto', () => {
    expect(editorToConfig(OPTIONS, editorFromConfig(OPTIONS))).toEqual({});
    const s = editorFromConfig(OPTIONS);
    const edited = {
      ...s,
      order: moveItem(s.order, 2, -1),
      checked: ['a', 'c'],
      limit: '25',
      visible: false,
    };
    expect(editorToConfig(OPTIONS, edited)).toEqual({ visible: false, items: ['a', 'c'], limit: 25 });
  });
  test('limitProblem valida entero y rango', () => {
    expect(limitProblem(OPTIONS, '10')).toBeNull();
    expect(limitProblem(OPTIONS, '1')).toMatch(/entre 5 y 50/);
    expect(limitProblem(OPTIONS, 'x')).toMatch(/entero/);
    expect(limitProblem({}, 'x')).toBeNull();
  });
});

test('changedComponentIds lista solo componentes distintos entre publicado y borrador', () => {
  const published = setComponent(EMPTY, 'a', { limit: 5 });
  const draft = setText(
    setComponent(setComponent(EMPTY, 'a', { limit: 5 }), 'b', { visible: false }),
    'es',
    'k:x',
    'y',
  );
  expect([...changedComponentIds(published, draft)]).toEqual(['b']);
});

test('missingVariables detecta variables del original omitidas', () => {
  expect(missingVariables('Hola {{name}}, tienes {{ count }}', 'Hola {{name}}')).toEqual(['count']);
  expect(missingVariables('Hola', 'Adiós')).toEqual([]);
});

test('flattenTexts produce las claves ns:ruta con su texto', () => {
  expect(flattenTexts({ home: { hero: { title: 'Hola' }, cta: 'Ir' } })).toEqual({
    'home:hero.title': 'Hola',
    'home:cta': 'Ir',
  });
});
