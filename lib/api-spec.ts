import spec from '../openapi.json';

/** The slice of JSON Schema that openapi.json uses. */
export type Schema = {
  $ref?: string;
  type?: string | string[];
  description?: string;
  enum?: (string | number)[];
  const?: unknown;
  format?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  anyOf?: Schema[];
  oneOf?: Schema[];
  additionalProperties?: Schema | boolean;
  contentSchema?: Schema;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  maxItems?: number;
  default?: unknown;
};
type Parameter = { name: string; in: 'path' | 'query' | 'header'; required?: boolean; description?: string; schema: Schema };
type Content = Record<string, { schema: Schema }>;
type Operation = {
  summary?: string;
  description?: string;
  'x-scope'?: string;
  parameters?: Parameter[];
  requestBody?: { required?: boolean; content: Content };
  responses: Record<string, { description: string; content?: Content }>;
};

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
const paths = spec.paths as unknown as Record<string, Partial<Record<Method, Operation>>>;
const schemas = spec.components.schemas as unknown as Record<string, Schema>;
export const BASE_URL = spec.servers[0].url;

export const operation = (path: string, method: Method) => paths[path]?.[method];

export function resolve(s: Schema): Schema {
  return s.$ref ? resolve(schemas[s.$ref.split('/').pop()!]) : s;
}

const SAFE_INT = 9007199254740991;
const variantsOf = (s: Schema) => (s.anyOf ?? s.oneOf ?? []).map(resolve);
const isNull = (s: Schema) => s.type === 'null';

/** One row of a field table; nested objects become children, alternatives become variants. */
export type Field = {
  name: string;
  type: string;
  required: boolean;
  nullable: boolean;
  description?: string;
  values?: string[];
  limits?: string;
  children?: Field[];
  variants?: { label: string; fields: Field[] }[];
};

export function typeLabel(raw: Schema): string {
  const s = resolve(raw);
  const variants = variantsOf(s).filter((v) => !isNull(v));
  if (variants.length) return [...new Set(variants.map(typeLabel))].join(' or ');
  if (s.const !== undefined) return JSON.stringify(s.const);
  const types = (Array.isArray(s.type) ? s.type : [s.type ?? 'object']).filter((t) => t !== 'null');
  const t = types[0] ?? 'object';
  if (t === 'array') return `${s.items ? typeLabel(s.items) : 'any'}[]`;
  if (t === 'object' && !s.properties && s.additionalProperties && typeof s.additionalProperties === 'object') return `map of ${typeLabel(s.additionalProperties)}`;
  if (s.format === 'binary') return 'file';
  return t;
}

const nullable = (s: Schema) => (Array.isArray(s.type) && s.type.includes('null')) || variantsOf(s).some(isNull);

function limitsOf(s: Schema): string | undefined {
  const parts: string[] = [];
  if (s.minimum !== undefined && s.minimum > -SAFE_INT) parts.push(`min ${s.minimum}`);
  if (s.maximum !== undefined && s.maximum < SAFE_INT) parts.push(`max ${s.maximum}`);
  if (s.minLength !== undefined && s.minLength > 1) parts.push(`${s.minLength}+ chars`);
  if (s.maxLength !== undefined) parts.push(`up to ${s.maxLength} chars`);
  if (s.maxItems !== undefined) parts.push(`up to ${s.maxItems} items`);
  if (s.default !== undefined) parts.push(`default ${JSON.stringify(s.default)}`);
  return parts.length ? parts.join(', ') : undefined;
}

const objectOf = (s: Schema): Schema | undefined => {
  const r = resolve(s);
  if (r.properties) return r;
  if (r.items) return objectOf(r.items);
  const objects = variantsOf(r).filter((v) => !isNull(v));
  return objects.length === 1 ? objectOf(objects[0]) : undefined;
};

export function fieldsOf(raw: Schema, depth = 0): Field[] {
  const s = resolve(raw.contentSchema ?? raw);
  if (!s.properties || depth > 4) return [];
  return Object.entries(s.properties).map(([name, prop]) => {
    const r = resolve(prop.contentSchema ?? prop);
    const shape = objectOf(r);
    const alternatives = variantsOf(r).filter((v) => !isNull(v));
    const objectVariants = alternatives.filter((v) => v.properties);
    return {
      name,
      type: prop.contentSchema ? `JSON (${typeLabel(prop.contentSchema)})` : typeLabel(r),
      required: s.required?.includes(name) ?? false,
      nullable: nullable(r),
      description: r.description ?? prop.description ?? alternatives.find((v) => v.description)?.description,
      values: (r.enum ?? (r.items && resolve(r.items).enum))?.map(String),
      limits: limitsOf(r),
      children: shape && objectVariants.length < 2 ? fieldsOf(shape, depth + 1) : prop.contentSchema ? fieldsOf(prop.contentSchema, depth + 1) : undefined,
      variants: objectVariants.length > 1 ? objectVariants.map((v) => ({ label: v.description ?? `Send { ${Object.keys(v.properties!).join(', ')} }`, fields: fieldsOf(v, depth + 1) })) : undefined,
    };
  });
}

// Example values for the request and response samples: realistic names where the field is known, type placeholders otherwise.
const KNOWN: Record<string, unknown> = {
  slicer: 'bambu-studio',
  engine_release: 'bambu-studio@02.09.01.70+02.09.00.74',
  release: 'bambu-studio@02.09.01.70+02.09.00.74',
  printer: 'Bambu Lab A1 0.4 nozzle',
  process: '0.20mm Standard @BBL A1',
  filament: 'Bambu PLA Basic @BBL A1',
  plate_type: 'Textured PEI Plate',
  plate: 'Textured PEI Plate',
  callback_url: 'https://shop.example.com/hooks/superslice',
  source_url: 'https://example.com/bracket.stl',
  filename: 'bracket.stl',
  currency: 'USD',
  print_time_s: 1208,
  filament_g: 7.92,
  filament_mm: 2655.4,
};

// ID prefixes from superslice-api src/ids.ts, picked by the object an id sits in.
const ID_PREFIX: Record<string, string> = { slices: 'job', paired_slice: 'job', models: 'mdl', model: 'mdl', presets: 'pst', preset: 'pst' };

export function example(raw: Schema, name = '', depth = 0, idPrefix = 'id'): unknown {
  const s = resolve(raw.contentSchema ?? raw);
  if (name in KNOWN && typeof KNOWN[name] !== 'object') {
    const t = Array.isArray(s.type) ? s.type[0] : s.type;
    if (!t || typeof KNOWN[name] === (t === 'integer' ? 'number' : t)) return KNOWN[name];
  }
  if (s.const !== undefined) return s.const;
  if (s.enum) return s.enum[0];
  if (s.default !== undefined) return s.default;
  const alternatives = variantsOf(s).filter((v) => !isNull(v));
  if (alternatives.length) return example(alternatives[0], name, depth, idPrefix);
  const t = (Array.isArray(s.type) ? s.type.find((x) => x !== 'null') : s.type) ?? (s.properties ? 'object' : 'string');
  if (depth > 5) return null;
  switch (t) {
    case 'object':
      if (s.properties) return Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, example(v, k, depth + 1, ID_PREFIX[k] ?? idPrefix)]));
      return {};
    case 'array':
      return s.items ? [example(s.items, name, depth + 1, idPrefix)] : [];
    case 'integer':
      return s.minimum && s.minimum > 0 ? s.minimum : 0;
    case 'number':
      return 0;
    case 'boolean':
      return true;
    default:
      if (s.format === 'date-time' || name.endsWith('_at')) return '2026-12-03T10:00:00Z';
      if (name === 'id') return `${idPrefix}_01936f...`;
      if (name.endsWith('_id')) return `${ID_PREFIX[name.replace(/_id$/, '')] ?? 'id'}_01936f...`;
      return 'string';
  }
}

/** The prefix of ids on a path's resource, for its examples. */
export const idPrefixOf = (path: string) => ID_PREFIX[path.split('/')[2]] ?? 'id';

/** The 2xx response a caller gets on success, with its schema when it has a body. */
export function successOf(op: Operation) {
  const [status, res] = Object.entries(op.responses).find(([code]) => code.startsWith('2')) ?? [];
  return status ? { status, description: res!.description, schema: res!.content && Object.values(res!.content)[0]?.schema } : undefined;
}

export function curlOf(path: string, method: Method, op: Operation): string {
  const url = BASE_URL + path.replace(/\{(\w+)\}/g, (_, p) => (p === 'id' ? 'ID' : p.toUpperCase()));
  const query = (op.parameters ?? []).filter((p) => p.in === 'query' && p.required).map((p) => `${p.name}=${encodeURIComponent(String(example(p.schema, p.name)))}`);
  const lines = [`curl${method === 'get' ? '' : ` -X ${method.toUpperCase()}`} "${url}${query.length ? `?${query.join('&')}` : ''}"`, '  -H "Authorization: Bearer $SUPERSLICE_API_KEY"'];
  const content = op.requestBody?.content ?? {};
  const multipart = content['multipart/form-data'];
  const json = content['application/json'];
  if (json) {
    lines.push('  -H "Content-Type: application/json"', `  -d '${JSON.stringify(example(json.schema, '', 0, idPrefixOf(path)), null, 2).replace(/\n/g, '\n  ')}'`);
  } else if (multipart) {
    for (const [name, prop] of Object.entries(resolve(multipart.schema).properties ?? {})) {
      const r = resolve(prop);
      const value = example(r, name);
      lines.push(r.format === 'binary' ? `  -F ${name}=@bracket.stl` : `  -F '${name}=${typeof value === 'string' ? value : JSON.stringify(value)}'`);
    }
  }
  return lines.join(' \\\n');
}

export type { Operation, Parameter };
