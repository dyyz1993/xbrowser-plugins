import { z } from 'zod/v4';

export function parameterFields(schema) {
  if (!schema) return [];
  const input = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  return Object.entries(input.properties ?? {}).map(([key, field]) => {
    const type = field.enum?.join(' | ') || field.type ||
      field.anyOf?.map(choice => choice.type || 'unknown').join(' | ') || 'unknown';
    return {
      name: '--' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase()),
      type,
      required: input.required?.includes(key) ?? false,
      ...(field.description ? { description: field.description } : {}),
      ...(['boolean', 'number'].includes(typeof field.default) ? { default: field.default } : {}),
    };
  });
}

function typeOf(schema) {
  if (!schema || schema.$ref) return 'JSON';
  if (schema.enum) return schema.enum.join(' | ');
  const variants = schema.anyOf ?? schema.oneOf;
  if (variants) return [...new Set(variants.map(typeOf))].join(' | ');
  if (schema.type === 'array') return 'Array<' + typeOf(schema.items) + '>';
  return schema.type ?? 'JSON';
}

// Names are relative to the command's data. "[]" denotes an array element,
// not a property that the caller should look up on the returned object.
export function resultFields(schema) {
  if (!schema) return [];
  const root = z.toJSONSchema(schema, { io: 'output', unrepresentable: 'any' });
  const options = root.anyOf ?? root.oneOf ?? [root];
  const fields = new Map();
  for (const option of options) {
    const array = option.type === 'array';
    const item = array ? option.items : option;
    if (!item?.properties || !Object.keys(item.properties).length) {
      // Document the root once for nullable objects, scalar and open-ended results.
      const name = array && options.length === 1 ? '[]' : '$';
      const type = name === '[]' ? typeOf(item) : typeOf(root);
      fields.set(name, { name, type, required: true, description: name === '[]' ? item?.description : root.description });
      continue;
    }
    for (const [key, property] of Object.entries(item.properties)) {
      const name = (array ? '[].' : '') + key;
      const previous = fields.get(name);
      const types = new Set([...(previous?.types ?? []), typeOf(property)]);
      fields.set(name, {
        name, types, type: [...types].join(' | '),
        required: options.every(branch => {
          const list = branch.type === 'array';
          return array === list && (list ? branch.items : branch)?.required?.includes(key);
        }),
        description: previous?.description ?? property.description,
      });
    }
  }
  return Array.from(fields.values(), ({ name, type, required, description }) =>
    ({ name, type, required, ...(description ? { description } : {}) }));
}

// Compare names, not prose. An author can describe a dynamic object more precisely than the schema.
export function checkFields(doc, parameters, outputs) {
  const actual = new Map(parameters.map(field => [field.name, field.required]));
  const written = new Map((doc.parameters ?? []).map(field => [field.name, field.required]));
  const issues = [];
  for (const [key, required] of actual) {
    if (required && !written.has(key)) issues.push('missing ' + key);
    else if (written.get(key) != null && written.get(key) !== required) issues.push('check required for ' + key);
  }
  for (const key of written.keys()) {
    if (!actual.has(key)) issues.push('unknown ' + key);
  }
  if (outputs.length && !outputs.some(field => field.name === '$' && field.type === 'object')) {
    const keys = new Set(outputs.map(field => field.name));
    for (const field of doc.output ?? []) {
      if (!keys.has(field.name)) issues.push('unknown output ' + field.name);
    }
  }
  if (issues.length) throw new Error(doc.name + ': ' + issues.join(', '));
}
