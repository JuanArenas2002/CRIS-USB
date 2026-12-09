import { z } from 'zod';

/**
 * Propiedad de un contrato: path con la notación del catálogo (raíz array → '[]', objeto → 'a.b',
 * elemento de array → 'a[]'). `type` = 'object' | 'array' | 'record' | 'string' | 'number' | …
 */
export interface SchemaNode {
  path: string;
  type: string;
  optional: boolean;
  nullable: boolean;
}

type Json = {
  type?: string | string[];
  properties?: Record<string, Json>;
  required?: string[];
  items?: Json;
  anyOf?: Json[];
  oneOf?: Json[];
  additionalProperties?: boolean | Json;
  $ref?: string;
  enum?: unknown[];
  const?: unknown;
};

/** Aplana anyOf/oneOf con `null` (nullable) y resuelve `$ref` locales. */
function normalize(
  node: Json,
  root: Json & { $defs?: Record<string, Json> },
): { node: Json; nullable: boolean } {
  let current = node;
  let nullable = false;
  for (let guard = 0; guard < 20; guard++) {
    if (current.$ref?.startsWith('#/$defs/')) {
      current = root.$defs?.[current.$ref.slice('#/$defs/'.length)] ?? {};
      continue;
    }
    const union = current.anyOf ?? current.oneOf;
    if (union) {
      const rest = union.filter((u) => u.type !== 'null');
      nullable ||= rest.length !== union.length;
      if (rest.length === 1) {
        current = rest[0]!;
        continue;
      }
      // ponytail: unión de varios tipos reales → se resume como 'a|b' sin descender (no hay casos hoy).
      const types = rest.map((u) => (Array.isArray(u.type) ? u.type.join('|') : (u.type ?? 'any')));
      return { node: { type: types.join('|') || 'any' }, nullable };
    }
    if (Array.isArray(current.type) && current.type.includes('null')) {
      nullable = true;
      const types = current.type.filter((x) => x !== 'null');
      current = { ...current, type: types.length === 1 ? types[0] : types };
      continue;
    }
    break;
  }
  return { node: current, nullable };
}

const typeOf = (n: Json): string => {
  if (n.properties) return 'object';
  if (Array.isArray(n.type)) return n.type.join('|');
  if (n.type) return n.type;
  if (n.additionalProperties) return 'record';
  if (n.const !== undefined || n.enum) return 'string';
  return 'any';
};

/** Árbol de propiedades del esquema de entrada (lo que el BFF envía y el cliente valida). */
export function schemaTree(schema: z.ZodType): SchemaNode[] {
  const root = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as Json & {
    $defs?: Record<string, Json>;
  };
  const out: SchemaNode[] = [];

  const walk = (raw: Json, path: string, optional: boolean) => {
    const { node, nullable } = normalize(raw, root);
    // Un objeto sin propiedades fijas pero con additionalProperties es un mapa (z.record): hoja.
    const isRecord = !node.properties && !!node.additionalProperties && node.type === 'object';
    const type = isRecord ? 'record' : typeOf(node);
    if (path) out.push({ path, type, optional, nullable });
    if (node.properties) {
      const required = new Set(node.required ?? []);
      for (const [key, child] of Object.entries(node.properties)) {
        walk(child, path ? `${path}.${key}` : key, !required.has(key));
      }
    } else if (type === 'array' && node.items && !Array.isArray(node.items)) {
      walk(node.items, `${path}[]`, false);
    }
  };

  walk(root, '', false);
  return out;
}
