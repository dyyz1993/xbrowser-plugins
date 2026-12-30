/**
 * Compile each entry with only its own imports. A single tsc invocation merges
 * CommandContext augmentations across siblings and can hide missing imports.
 * Shared library source files are cached. Diagnostics are computed per program.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const options = {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  allowImportingTsExtensions: true,
  skipLibCheck: true,
  noEmit: true,
  types: ['node'],
};
const base = ts.createCompilerHost(options);
const libraries = new Map();
const host = {
  ...base,
  getSourceFile(file, ...args) {
    if (!file.includes('node_modules/') && !file.endsWith('.d.ts')) {
      return base.getSourceFile(file, ...args);
    }
    if (!libraries.has(file)) libraries.set(file, base.getSourceFile(file, ...args));
    return libraries.get(file);
  },
};

let checked = 0;
let failed = 0;
for (const entry of readdirSync('plugins', { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dir = resolve('plugins', entry.name);
  const file = join(dir, 'package.json');
  if (!existsSync(file)) continue;
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  if (!pkg.xbrowser?.slug) continue;

  const program = ts.createProgram([join(dir, pkg.main || 'index.ts')], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  checked++;
  if (diagnostics.length) {
    failed++;
    process.stderr.write(ts.formatDiagnostics(diagnostics, host));
  }
}

process.stdout.write(`Plugin entry points: ${checked - failed} of ${checked} passed\n`);
if (!checked || failed) process.exitCode = 1;
