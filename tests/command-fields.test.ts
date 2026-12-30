import { expect, it } from 'vitest';
import { z } from 'zod/v4';
import { checkFields, parameterFields, resultFields } from '../scripts/command-fields.mjs';

it('documents object arrays without inventing a wrapper', () => {
  const rows = z.array(z.object({
    id: z.number().describe('Identifier'),
    tags: z.array(z.string()).optional(),
  }));
  expect(resultFields(rows)).toEqual([
    { name: '[].id', type: 'number', required: true, description: 'Identifier' },
    { name: '[].tags', type: 'Array<string>', required: false },
  ]);
  expect(resultFields(z.array(z.string()))).toEqual([{ name: '[]', type: 'string', required: true }]);
});

it('keeps names unique and only marks shared fields required across alternatives', () => {
  const either = z.union([z.object({ result: z.boolean(), reason: z.string() }), z.object({ result: z.number() })]);
  expect(resultFields(either)).toEqual([
    { name: 'result', type: 'boolean | number', required: true },
    { name: 'reason', type: 'string', required: false },
  ]);
  expect(resultFields(z.union([z.array(z.object({ name: z.string() })), z.object({ markdown: z.string() })]))).toEqual([
    { name: '[].name', type: 'string', required: false },
    { name: 'markdown', type: 'string', required: false },
  ]);
});

it('preserves null, JSON, and unspecified results', () => {
  expect(resultFields(z.object({ code: z.string().nullable() }).nullable())).toEqual([
    { name: 'code', type: 'string | null', required: false },
    { name: '$', type: 'object | null', required: true },
  ]);
  expect(resultFields(z.json()).map(field => field.name)).toEqual(['$']);
  expect(resultFields()).toEqual([]);
});

it('keeps CLI option names and catches docs for an older command', () => {
  const args = parameterFields(z.object({ userId: z.string(), limit: z.number().default(10) }));
  const results = resultFields(z.array(z.object({ title: z.string() })));
  expect(args).toEqual([
    { name: '--user-id', type: 'string', required: true },
    { name: '--limit', type: 'number', required: false, default: 10 },
  ]);
  expect(() => checkFields({ name: 'read', parameters: args, output: results }, args, results)).not.toThrow();
  expect(() => checkFields({
    name: 'read', parameters: [{ name: '--old-id' }, { name: '--limit', required: true }],
    output: [{ name: 'items' }],
  }, args, results)).toThrow('read: missing --user-id, check required for --limit, unknown --old-id, unknown output items');
});
