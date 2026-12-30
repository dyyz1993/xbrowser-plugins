/**
 * Load the repository's own registrations, never invoke a command. Run in a
 * checkout without release credentials. The uploader only reads static files.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkFields, parameterFields, resultFields } from './command-fields.mjs';
import { checkReadme } from './plugin-readme.mjs';
import { Core } from '@dyyz1993/xcli-core';
import { isPublishable, readCommandDocs, readMarketMaterials } from './publish-plugins.mjs';

// xcli-core 0.23 accepts loginRequired in a command registration but only
// retains the older requiresLogin flag in the stored CommandEntry. Capture
// the author's explicit value on this loader, without modifying prototypes.
function captureLoginRules(api) {
  const rules = new WeakMap();
  const create = api.createSite.bind(api);
  api.createSite = config => {
    const site = create(config);
    const register = site.command.bind(site);
    site.command = (name, options) => {
      const result = register(name, options);
      const entry = site.getCommand(name);
      if (entry && options.loginRequired) rules.set(entry, options.loginRequired);
      return result;
    };
    return site;
  };
  return entry => rules.get(entry) ?? entry.loginRequired ?? (entry.requiresLogin ? 'required' : undefined);
}

function describe(entry, loginRequired) {
  const { name, description } = entry;
  const fields = parameterFields(entry.parameters);
  const output = resultFields(entry.result);
  // Do not populate example invocations from developer-specific paths or credentials.
  const examples = (entry.examples ?? []).filter(example =>
    example.cmd?.startsWith('xbrowser ') &&
    !/(?:token|password|cookie|secret|--[\w-]*key\b|\/Users\/|\/home\/|\.env|~\/\.ssh)/i.test(example.cmd),
  );
  return {
    name, description, loginRequired,
    ...(fields.length ? { parameters: fields } : {}),
    ...(output.length ? { output } : {}),
    ...(examples.length ? { examples } : {}),
  };
}

const write = process.argv.includes('--write');
const selected = new Set(process.argv.slice(2).filter(arg => arg !== '--write'));
let count = 0;
let commands = 0;
let ready = 0;

for (const folder of readdirSync('plugins', { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const dir = resolve('plugins', folder.name);
  const manifest = join(dir, 'package.json');
  if (!existsSync(manifest)) continue;
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  const meta = pkg.xbrowser;
  if (!meta?.slug || (selected.size && !selected.has(meta.slug))) continue;
  const slug = meta.slug;
  const core = new Core({
    name: 'xbrowser', version: '0.1.0', description: 'Plugin metadata checks',
    configDirName: '.xbrowser', envPrefix: 'XBROWSER', pluginDirs: [],
  });
  try {
    const loginRule = captureLoginRules(core.loader.getAPI());
    await core.loader.loadPlugin(join(dir, pkg.main || 'index.ts'), slug);
    const site = core.loader.getSite(slug);
    if (!site) throw new Error('register a site with the declared slug');
    if (folder.name !== slug || pkg.version !== meta.version) throw new Error('check directory, slug and version');
    const registered = site.getAllCommands().map(c => c.name);
    const declared = meta.commands ?? [];
    if (!declared.length || declared.slice().sort().join('\n') !== registered.slice().sort().join('\n')) {
      const missing = registered.filter(name => !declared.includes(name));
      const outdated = declared.filter(name => !registered.includes(name));
      throw new Error(`check xbrowser.commands (missing: ${missing.join(', ') || '-'}, obsolete: ${outdated.join(', ') || '-'})`);
    }
    commands += declared.length;
    count++;
    const publishable = isPublishable(dir, pkg);
    const sidecar = join(dir, 'xbrowser-commands.json');
    if (write && !existsSync(sidecar) && !meta.commandsDocs) {
      const docs = declared.map(name => {
        const entry = site.getCommand(name);
        return describe(entry, loginRule(entry));
      });
      writeFileSync(sidecar, '[\n' + docs.map(doc => '  ' + JSON.stringify(doc)).join(',\n') + '\n]\n', { flag: 'wx' });
    }
    const docs = readCommandDocs(dir, pkg);
    for (const doc of docs) {
      const entry = site.getCommand(doc.name);
      const rule = loginRule(entry);
      checkFields(doc, parameterFields(entry.parameters), resultFields(entry.result));
      if (rule && rule !== doc.loginRequired) throw new Error(doc.name + ': set loginRequired to ' + rule);
    }
    if ((site.config.requiresLogin || docs.some(doc => doc.loginRequired === 'required')) &&
        meta.requiresLogin !== true) {
      throw new Error('declare xbrowser.requiresLogin for the site or its authenticated commands');
    }
    checkReadme(dir, pkg, docs, write);
    if (publishable) {
      readMarketMaterials(dir, pkg);
      ready++;
    }
  } catch (error) {
    process.stderr.write(slug + ': ' + error.message + '\n');
    process.exitCode = 1;
  }
}

if (!count || count < selected.size) process.exitCode = 1;
process.stdout.write(`Checked ${count} plugins, ${commands} commands, ${ready} marketplace candidates\n`);
