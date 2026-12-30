import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkReadme } from '../scripts/plugin-readme.mjs';

const pkg = { description: 'Example site', xbrowser: { slug: 'demo', requiresLogin: true } };
const docs = [{
  name: 'read',
  description: 'Read A | B',
  loginRequired: 'optional' as const,
  parameters: [{ name: '--page', required: true }, { name: '--size' }],
}];

describe('plugin reference generation', () => {
  let dir: string;
  let readme: string;
  let market: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'xbrowser-docs-'));
    readme = join(dir, 'README.md');
    market = join(dir, 'MARKET_DESCRIPTION.md');
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('checks without writing and never creates market submission materials', () => {
    expect(() => checkReadme(dir, pkg, docs, false)).toThrow('docs:commands demo');
    expect(existsSync(readme)).toBe(false);
    checkReadme(dir, pkg, docs, true);
    const text = readFileSync(readme, 'utf8');
    expect(text).toContain('Read A \\| B');
    expect(text).toContain('`--page` | 可选');
    expect(text).not.toContain('--size');
    expect(text).toContain('xbrowser demo read --help');
    expect(existsSync(market)).toBe(false);
    checkReadme(dir, pkg, docs, false);
  });

  it('keeps author text and refreshes only an explicitly managed section', () => {
    writeFileSync(readme, 'hand-written text\n');
    writeFileSync(market, '# Title\n<!-- xbrowser:commands -->\nold\n<!-- /xbrowser:commands -->\nCredits');
    expect(() => checkReadme(dir, pkg, docs, false)).toThrow('MARKET_DESCRIPTION.md');
    checkReadme(dir, pkg, docs, true);
    expect(readFileSync(readme, 'utf8')).toBe('hand-written text\n');
    const text = readFileSync(market, 'utf8');
    expect(text.startsWith('# Title\n')).toBe(true);
    expect(text.endsWith('\nCredits')).toBe(true);
    expect(text).toContain('`--page`');
    expect(text).not.toContain('old');
    checkReadme(dir, pkg, docs, false);
  });

  it.each([
    '<!-- xbrowser:commands -->',
    '<!-- /xbrowser:commands --><!-- xbrowser:commands -->',
    '<!-- xbrowser:commands --><!-- xbrowser:commands --><!-- /xbrowser:commands -->',
  ])('does not overwrite malformed markers %s', text => {
    writeFileSync(readme, text);
    expect(() => checkReadme(dir, pkg, docs, true)).toThrow('markers');
    expect(readFileSync(readme, 'utf8')).toBe(text);
  });
});
