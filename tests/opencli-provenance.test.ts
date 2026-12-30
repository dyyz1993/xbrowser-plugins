import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { DEFAULT_PLUGINS_DIR, readMarketMaterials } from '../scripts/publish-plugins.mjs';
import type { PluginPackage } from '../scripts/publish-plugins.mjs';

// Keep this independent of package.json. A mistaken MIT-only declaration (as
// on npm) would otherwise also turn off the mixed-license publication checks.
// See PLUGIN_SOURCES.md for the surviving entries and subsequent implementations.
const migration = '897eb4e526d30f4367130f0536f4dc4ad7adf037';
const withCommands = [
  'apple-podcasts', 'arxiv', 'bbc', 'dianping', 'dictionary', 'douban',
  'github-trending', 'google-scholar', 'hackernews', 'hf', 'homebrew', 'npm',
  'smzdm', 'ths', 'tieba', 'weread', 'wikidata', 'wikipedia', 'xueqiu', 'yahoo-finance',
];
const siteScaffolds = [
  'bloomberg', 'booking', 'boss', 'confluence', 'ctrip', 'eastmoney', 'imdb', 'jira',
  'kimi', 'pixiv', 'reuters', 'spotify', 'substack', 'tdx', 'v2ex', 'youtube',
];

it.each([...withCommands, ...siteScaffolds])('retains OpenCLI attribution for %s', slug => {
  const dir = join(DEFAULT_PLUGINS_DIR, slug);
  const read = (file: string) => readFileSync(join(dir, file), 'utf8');
  const pkg: PluginPackage = JSON.parse(read('package.json'));
  expect(pkg.license).toBe('(MIT AND Apache-2.0)');
  expect(pkg.xbrowser?.license ?? pkg.license).toBe(pkg.license);
  const { readme } = readMarketMaterials(dir, pkg);
  const notice = read('NOTICE');
  expect(notice).toContain('https://github.com/jackwener/OpenCLI');
  expect(notice).toContain('Copyright 2025 jackwener');
  expect(notice).toContain(migration);
  expect(readme).toContain('OpenCLI');
  if (siteScaffolds.includes(slug)) {
    // A site registration has no handlers. Keep a separate reference to
    // the later implementation when describing that site's provenance.
    expect(notice.replaceAll(migration, '')).toMatch(/\b[a-f0-9]{40}\b/);
  }
});
