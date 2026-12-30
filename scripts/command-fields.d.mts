import type { ZodType } from 'zod/v4';

interface Field {
  name: string;
  type: string;
  required: boolean;
  description?: string;
}

export function resultFields(schema?: ZodType): Field[];
export function parameterFields(schema?: ZodType): Field[];
export function checkFields(
  doc: { name: string; parameters?: { name: string; required?: boolean }[]; output?: { name: string }[] },
  parameters: Field[], outputs: Field[]
): void;
