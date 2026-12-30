/**
 * scripts/publish-plugins.mjs 的测试。
 *
 * 不发真实网络请求：进程内的用例注入假的 fetch；命令行级的用例把市场地址指到
 * 127.0.0.1 上的假市场（或一个没人监听的端口）。用到的令牌一律是假的。
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_MARKETPLACE_URL,
  DEFAULT_PLUGINS_DIR,
  buildMetadata,
  decide,
  findPublishablePlugins,
  isPublishable,
  lookupRemote,
  parseArgs,
  parseOnly,
  redact,
  run,
  versionGt,
} from '../scripts/publish-plugins.mjs';
import type {
  FetchLike,
  Logger,
  PluginCandidate,
  PluginPackage,
  RemoteLookup,
  RunOptions,
} from '../scripts/publish-plugins.mjs';

import { execFile } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT: string = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = join(ROOT, 'scripts', 'publish-plugins.mjs');
/** A fake token; several tests assert that it never reaches any output. */
const TOKEN = 'fake-token-must-not-print-9c1f7e';
const MARKET_FILES = ['CHANGELOG.md', 'MARKET_DESCRIPTION.md', 'LICENSE'];

let workDir: string | undefined;

function makeTmp(): string {
  return mkdtempSync(join(tmpdir(), 'xbp-publish-test-'));
}

afterEach(() => {
  if (workDir) rmSync(workDir, { recursive: true, force: true });
  workDir = undefined;
});

interface PluginSpec {
  version?: string;
  /** Defaults to the directory name; `null` writes no `xbrowser.slug`. */
  slug?: string | null;
  /** Which of the three market files to create; defaults to all three. */
  files?: string[];
  /** Extra files (path relative to the plugin directory → content). */
  extra?: Record<string, string>;
  pkg?: Record<string, unknown>;
}

function makePlugin(root: string, name: string, spec: PluginSpec = {}): string {
  const dir = join(root, 'plugins', name);
  mkdirSync(dir, { recursive: true });
  const slug = spec.slug === undefined ? name : spec.slug;
  const version = spec.version ?? '1.0.0';
  for (const f of spec.files ?? MARKET_FILES) {
    writeFileSync(join(dir, f), f === 'CHANGELOG.md' ? `## [${version}]\n\n- Update ${name}\n` : `# ${f}\n`);
  }
  writeFileSync(join(dir, 'index.ts'), 'export default function () {}\n');
  writeFileSync(join(dir, 'README.md'), `# ${name}\n`);
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({
      name: `xbrowser-plugin-${name}`,
      version,
      main: 'index.ts',
      type: 'module',
      description: `${name} plugin`,
      author: 'tester',
      license: 'MIT',
      keywords: ['keyword'],
      xbrowser: slug ? { slug, version, commands: ['run'], commandsDocs: [{ name: 'run', description: 'Run the example' }], tags: ['tag'] } : undefined,
      ...spec.pkg,
    }),
  );
  for (const [rel, content] of Object.entries(spec.extra ?? {})) {
    const target = join(dir, rel);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, content);
  }
  return dir;
}

/** A directory that is not a plugin (no slug), e.g. a shared toolkit. */
function makeInternalDir(root: string, name: string, pkg: Record<string, unknown>): string {
  const dir = join(root, 'plugins', name);
  mkdirSync(dir, { recursive: true });
  for (const f of MARKET_FILES) writeFileSync(join(dir, f), `# ${f}\n`);
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
  return dir;
}

function captureLog(): Logger & { lines: string[] } {
  const lines: string[] = [];
  return {
    lines,
    log: (...args: unknown[]) => {
      lines.push(args.join(' '));
    },
    error: (...args: unknown[]) => {
      lines.push(args.join(' '));
    },
  };
}

type RemoteState = string | null | 'error' | 'throw';
interface FakePost {
  url: string;
  authorization: string | null;
  metadata: Record<string, unknown>;
  fileName: string;
  bytes: Buffer;
  checksum: string;
}
type Responder = (post: FakePost) => { status: number; body: unknown };

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/**
 * Fake market. GET /api/plugins/<slug>: a string is the market version,
 * null (or an unknown slug) is 404 "Plugin not found", 'error' is HTTP 500,
 * 'throw' never answers. POST /api/plugins/publish records the upload.
 */
function createFakeRegistry(remotes: Record<string, RemoteState> = {}, respond?: Responder) {
  const gets: string[] = [];
  const posts: FakePost[] = [];
  const fakeFetch: FetchLike = async (input, init) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(raw).pathname;
    if (!init || (init.method ?? 'GET') === 'GET') {
      if (path === '/api/plugins/mine') return jsonResponse(200, { success: true, data: { items: [], total: 0 } });
      gets.push(path);
      const slug = decodeURIComponent(path.slice('/api/plugins/'.length));
      const state = remotes[slug] ?? null;
      if (state === 'throw') throw new TypeError('fetch failed');
      if (state === 'error') {
        return jsonResponse(500, { success: false, error: `lookup failed for ${slug}` });
      }
      if (state === null) {
        return jsonResponse(404, {
          success: false,
          error: `Plugin not found: ${slug}`,
          status: 404,
        });
      }
      return jsonResponse(200, { success: true, data: { slug, version: state } });
    }
    const form = init.body as FormData;
    const metadata = JSON.parse(await (form.get('metadata') as Blob).text()) as Record<string, unknown>;
    const file = form.get('files') as File;
    const post: FakePost = {
      url: raw,
      authorization: new Headers(init.headers).get('authorization'),
      metadata,
      fileName: file.name,
      bytes: Buffer.from(await file.arrayBuffer()),
      checksum: String(form.get('checksum')),
    };
    posts.push(post);
    const reply = respond?.(post);
    return jsonResponse(
      reply?.status ?? 200,
      reply?.body ?? {
        success: true,
        data: { slug: metadata.slug, version: metadata.version, status: 'approved' },
      },
    );
  };
  return { fetch: fakeFetch, gets, posts };
}

/** A temp plugins/ directory plus a fake market, wired into `run()` options. */
function harness(remotes: Record<string, RemoteState> = {}, respond?: Responder) {
  const dir = makeTmp();
  workDir = dir;
  const registry = createFakeRegistry(remotes, respond);
  const log = captureLog();
  const options = (extra: Partial<RunOptions> = {}): RunOptions => ({
    pluginsDir: join(dir, 'plugins'),
    url: 'https://market.test/',
    token: TOKEN,
    fetchImpl: registry.fetch,
    wait: async () => {},
    log,
    tmpDir: dir,
    ...extra,
  });
  return {
    dir,
    registry,
    log,
    options,
    plugin: (name: string, spec: PluginSpec = {}) => makePlugin(dir, name, spec),
    internal: (name: string, pkg: Record<string, unknown>) => makeInternalDir(dir, name, pkg),
  };
}

/** `tar -tzf` 列出的条目，去掉开头的 ./ 和结尾的 /。 */
function listTar(file: string): Promise<string[]> {
  return new Promise((resolve, reject) => {
    execFile('tar', ['-tzf', file], (err: Error | null, stdout: string) => {
      if (err) reject(err);
      else {
        resolve(
          stdout
            .split('\n')
            .filter(Boolean)
            .map((entry) => entry.replace(/^\.\//, '').replace(/\/$/, '')),
        );
      }
    });
  });
}

/** 和脚本无关的第二种算法（WebCrypto），用来核对 checksum。 */
async function sha256Hex(bytes: Buffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function components(entries: string[]): string[] {
  return entries.flatMap((entry) => entry.split('/'));
}

// ─── 命令行级：假的 marketplace 跑在 127.0.0.1 ───────────────────────────

interface FakeServer {
  url: string;
  gets: string[];
  posts: Array<{ path: string; authorization: string | null; body: Buffer }>;
  close(): Promise<void>;
}

async function startFakeServer(
  remotes: Record<string, string> = {},
  behavior: { echoTokenOnPublish?: boolean } = {},
): Promise<FakeServer> {
  const gets: string[] = [];
  const posts: FakeServer['posts'] = [];
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      res.setHeader('content-type', 'application/json');
      if (req.method === 'GET') {
        const path = req.url ?? '';
        if (path === '/api/plugins/mine') {
          res.end(JSON.stringify({ success: true, data: { items: [], total: 0 } }));
          return;
        }
        gets.push(path);
        const slug = decodeURIComponent(path.slice('/api/plugins/'.length));
        const version = remotes[slug];
        if (version === undefined) {
          res.statusCode = 404;
          res.end(
            JSON.stringify({ success: false, error: `Plugin not found: ${slug}`, status: 404 }),
          );
        } else {
          res.end(JSON.stringify({ success: true, data: { slug, version } }));
        }
        return;
      }
      posts.push({ path: req.url ?? '', authorization: req.headers.authorization ?? null, body });
      if (behavior.echoTokenOnPublish) {
        res.statusCode = 401;
        res.end(
          JSON.stringify({
            success: false,
            error: `invalid token: ${req.headers.authorization ?? '(none)'}`,
          }),
        );
        return;
      }
      const text = body.toString('latin1');
      const slug = /"slug":"([^"]+)"/.exec(text)?.[1] ?? '';
      const version = /"version":"([^"]+)"/.exec(text)?.[1] ?? '0.0.0';
      res.end(JSON.stringify({ success: true, data: { slug, version, status: 'approved' } }));
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const { port } = server.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}`,
    gets,
    posts,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

async function runCli(args: string[], env: Record<string, string | undefined>): Promise<CliResult> {
  const childEnv: Record<string, string | undefined> = { ...process.env };
  for (const key of [
    'XBROWSER_MARKETPLACE_TOKEN',
    'XBROWSER_MARKETPLACE_URL',
    'XBROWSER_PUBLISH_ONLY',
    'XBROWSER_PUBLISH_DRY_RUN',
  ]) {
    delete childEnv[key];
  }
  Object.assign(childEnv, env);
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [SCRIPT, ...args],
      { cwd: ROOT, env: childEnv, timeout: 60_000 },
      (err, stdout, stderr) => {
        // 起不来、超时这类不是退出码的失败记成 -1，用例照样判失败
        const code = err ? (typeof err.code === 'number' ? err.code : -1) : 0;
        resolve({ code, stdout, stderr });
      },
    );
  });
}

/** The first plugin in this repository that qualifies for the marketplace. */
function firstPublishable(): PluginCandidate {
  const [first] = findPublishablePlugins(join(ROOT, 'plugins'));
  if (!first) throw new Error('this repository has no publishable plugin to test against');
  return first;
}

// ─── 版本比较 ───────────────────────────────────────────────────────────

describe('versionGt', () => {
  it('is true only for a strictly higher version, compared numerically', () => {
    expect(versionGt('1.0.1', '1.0.0')).toBe(true);
    expect(versionGt('2.0.0', '1.9.9')).toBe(true);
    expect(versionGt('1.10.0', '1.9.0')).toBe(true);
    expect(versionGt('1.0.0', '1.0.0')).toBe(false);
    expect(versionGt('1.0.0', '1.2.0')).toBe(false);
    expect(versionGt('1.0', '1.0.0')).toBe(false);
  });
});

// ─── 哪些插件可发 ───────────────────────────────────────────────────────

describe('which plugins are publishable', () => {
  it('needs xbrowser.slug and CHANGELOG / MARKET_DESCRIPTION / LICENSE in the same directory', () => {
    workDir = makeTmp();
    const complete = makePlugin(workDir, 'complete');
    makePlugin(workDir, 'no-changelog', { files: ['MARKET_DESCRIPTION.md', 'LICENSE'] });
    makePlugin(workDir, 'no-market-description', { files: ['CHANGELOG.md', 'LICENSE'] });
    makePlugin(workDir, 'no-license', { files: ['CHANGELOG.md', 'MARKET_DESCRIPTION.md'] });
    makePlugin(workDir, 'no-slug', { slug: null });

    expect(findPublishablePlugins(join(workDir, 'plugins')).map((c) => c.slug)).toEqual(['complete']);
    const pkg = JSON.parse(readFileSync(join(complete, 'package.json'), 'utf8')) as PluginPackage;
    expect(isPublishable(complete, pkg)).toBe(true);
    expect(isPublishable(join(workDir, 'plugins', 'no-license'), { xbrowser: { slug: 'x' } })).toBe(false);
  });

  it('ignores internal directories without a slug and plugins with a broken package.json', () => {
    workDir = makeTmp();
    makePlugin(workDir, 'real');
    makeInternalDir(workDir, 'shared', { name: 'xbrowser-plugin-shared', version: '1.0.0' });
    const broken = makePlugin(workDir, 'broken');
    writeFileSync(join(broken, 'package.json'), '{ "name": "broken", ');

    const candidates = findPublishablePlugins(join(workDir, 'plugins'));
    expect(candidates.map((c) => c.name)).toEqual(['real']);
    expect(candidates[0]).toMatchObject({ slug: 'real', version: '1.0.0' });
  });
});

// ─── 查线上版本与判定 ───────────────────────────────────────────────────

describe('deciding what to publish', () => {
  const candidate: PluginCandidate = {
    name: 'demo',
    dir: '/plugins/demo',
    pkg: {},
    slug: 'demo',
    version: '1.0.1',
  };
  const remote = (fields: Partial<RemoteLookup>): RemoteLookup => ({
    ok: true,
    status: 200,
    version: null,
    notFound: false,
    ...fields,
  });

  it.each(['01.2.3', '2.0.0-rc.1', '2.0.0+local', '2.0.0junk', '9000000000000000.0.0'])(
    'never treats unsupported release %s as a newer version or a new listing',
    version => {
      expect(versionGt(version, '1.0.0')).toBe(false);
      expect(versionGt('3.0.0', version)).toBe(false);
      expect(decide(candidate, remote({ version })).action).toBe('unknown');
      expect(decide({ ...candidate, version }, remote({ ok: false, status: 404, notFound: true })).action).toBe('unknown');
    },
  );

  it('publishes when the local version is higher than the market', () => {
    expect(decide(candidate, remote({ version: '1.0.0' })).action).toBe('publish');
  });

  it('skips when the local version is equal to or lower than the market', () => {
    expect(decide(candidate, remote({ version: '1.0.1' }))).toMatchObject({ action: 'skip' });
    expect(decide(candidate, remote({ version: '2.0.0' }))).toMatchObject({ action: 'skip' });
  });

  it('publishes a plugin the market does not have yet (404)', () => {
    expect(decide(candidate, remote({ ok: false, status: 404, notFound: true })).action).toBe('publish');
  });

  it('does not publish when the market version could not be determined', () => {
    const lookup = remote({
      ok: false,
      status: 500,
      notFound: false,
      error: 'HTTP 500',
    });
    expect(decide(candidate, lookup)).toMatchObject({ action: 'unknown' });
    expect(decide(candidate, lookup).reason).toContain('查不到线上版本');
  });

  it('lookupRemote reads data.version and tells 404 apart from other failures', async () => {
    const registry = createFakeRegistry({ a: '2.0.0', b: null, c: 'error', d: 'throw' });
    const options = { url: 'https://market.test', fetchImpl: registry.fetch };
    expect(await lookupRemote('a', options)).toEqual({
      ok: true,
      status: 200,
      version: '2.0.0',
      notFound: false,
    });
    expect(await lookupRemote('b', options)).toEqual({
      ok: false,
      status: 404,
      version: null,
      notFound: true,
    });
    expect(await lookupRemote('c', options)).toMatchObject({
      ok: false,
      status: 500,
      version: null,
      notFound: false,
    });
    expect(await lookupRemote('d', options)).toMatchObject({
      ok: false,
      status: null,
      version: null,
      notFound: false,
      error: expect.any(String),
    });
  });
});

// ─── run()：发哪些、跳哪些 ──────────────────────────────────────────────

describe('run', () => {
  it('publishes only plugins whose local version is higher than the market, plus new ones', async () => {
    const h = harness({ newer: '1.0.0', same: '2.0.0', older: '1.2.0' });
    h.plugin('newer', { version: '1.0.1' });
    h.plugin('same', { version: '2.0.0' });
    h.plugin('older', { version: '1.0.0' });
    h.plugin('brand-new', { version: '0.1.0' });

    const summary = await run(h.options());

    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['brand-new', 'newer']);
    expect(summary.published.map((s) => s.replace(/\(.*\)$/, ''))).toEqual([
      'brand-new@0.1.0',
      'newer@1.0.1',
    ]);
    expect(summary.skipped).toEqual(['older@1.0.0（线上 1.2.0）', 'same@2.0.0（线上 2.0.0）']);
    expect(summary.failed).toEqual([]);
    expect(summary.exitCode).toBe(0);
  });

  it('never touches a plugin that lacks any of the three market files', async () => {
    const h = harness();
    h.plugin('incomplete', { files: ['CHANGELOG.md', 'LICENSE'] });
    h.plugin('complete');

    const summary = await run(h.options());

    expect(h.registry.gets).toEqual(['/api/plugins/complete']);
    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['complete']);
    expect(summary.published.map((s) => s.split('@')[0])).toEqual(['complete']);
  });

  it('--only handles just the named plugins and leaves the rest alone', async () => {
    const h = harness();
    h.plugin('alpha');
    h.plugin('beta');
    h.plugin('gamma');

    const summary = await run(h.options({ only: ['alpha', 'gamma'] }));

    expect(h.registry.gets).toEqual(['/api/plugins/alpha', '/api/plugins/gamma']);
    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['alpha', 'gamma']);
    expect(summary.published).toHaveLength(2);
    expect(summary.notFound).toEqual([]);
    expect(summary.exitCode).toBe(0);
  });

  it('--only fails loudly when a named plugin does not exist or is not publishable', async () => {
    const h = harness();
    h.plugin('alpha');
    h.plugin('half', { files: ['CHANGELOG.md'] });

    const summary = await run(h.options({ only: ['alpha', 'half', 'nope'] }));

    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['alpha']);
    expect(summary.notFound).toEqual(['half', 'nope']);
    expect(summary.exitCode).toBe(1);
    const output = h.log.lines.join('\n');
    expect(output).toContain('::error::');
    expect(output).toContain('half');
    expect(output).toContain('nope');
  });

  it('parseOnly accepts the comma-separated form used by the workflow input', () => {
    expect(parseOnly('a, b,,c')).toEqual(['a', 'b', 'c']);
    expect(parseOnly('devto')).toEqual(['devto']);
    expect(parseOnly('')).toEqual([]);
    expect(parseOnly(undefined)).toEqual([]);
  });

  it('--dry-run prints what would be published and skipped, and uploads nothing', async () => {
    const h = harness({ newer: '1.0.0', same: '2.0.0' });
    h.plugin('newer', { version: '1.0.1' });
    h.plugin('same', { version: '2.0.0' });

    const summary = await run(h.options({ dryRun: true }));

    expect(h.registry.posts).toHaveLength(0);
    expect(summary.dryRun).toBe(true);
    expect(summary.wouldPublish).toEqual(['newer@1.0.1']);
    expect(summary.published).toEqual([]);
    const output = h.log.lines.join('\n');
    expect(output).toMatch(/会发 newer：线上 1\.0\.0 → 1\.0\.1/);
    expect(output).toMatch(/跳过 same：本地 2\.0\.0，线上 2\.0\.0，不高于线上/);
    expect(output).toContain('dry-run');

    // 同一个市场，不带 --dry-run：实际上传的正是预览里那一个
    await run(h.options());
    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['newer']);
  });

  it('does not publish a plugin whose market version cannot be determined', async () => {
    const h = harness({ alpha: 'error', beta: 'throw' });
    h.plugin('alpha');
    h.plugin('beta');
    h.plugin('gamma');

    const summary = await run(h.options());

    expect(h.registry.posts.map((p) => p.metadata.slug)).toEqual(['gamma']);
    expect(summary.unknown.map((s) => s.split(/[（(]/)[0])).toEqual(['alpha', 'beta']);
    expect(summary.exitCode).toBe(1);
    expect(h.log.lines.join('\n')).toMatch(/查不到线上版本/);
  });
});

// ─── 失败与令牌 ─────────────────────────────────────────────────────────

describe('failures and the token', () => {
  it('never lets the token show up in any output, even when the market echoes it back', async () => {
    const h = harness({}, (post) =>
      post.metadata.slug === 'alpha'
        ? { status: 401, body: { success: false, error: `invalid token: ${TOKEN}` } }
        : { status: 500, body: `upload rejected for ${TOKEN}` },
    );
    h.plugin('alpha');
    h.plugin('beta');
    h.plugin('gamma');

    const summary = await run(h.options());

    // 令牌确实随请求发出去了——所以下面的断言测的是输出，不是“没用到令牌”
    expect(h.registry.posts).toHaveLength(3);
    expect(new Set(h.registry.posts.map((p) => p.authorization))).toEqual(
      new Set([`Bearer ${TOKEN}`]),
    );
    expect(summary.failed).toEqual(['alpha', 'beta', 'gamma']);
    expect(summary.exitCode).toBe(1);
    expect(h.log.lines.join('\n')).not.toContain(TOKEN);
  });

  it('redacts the token from arbitrary text', () => {
    expect(redact(`a ${TOKEN} b ${TOKEN}`, TOKEN)).toBe('a *** b ***');
    expect(redact('nothing to redact', TOKEN)).toBe('nothing to redact');
    expect(redact(undefined, TOKEN)).toBe('undefined');
  });

  it('refuses to run without a token', async () => {
    const h = harness();
    h.plugin('alpha');

    await expect(run(h.options({ token: '' }))).rejects.toThrow(/XBROWSER_MARKETPLACE_TOKEN/);
    expect(h.registry.gets).toEqual([]);
    expect(h.registry.posts).toEqual([]);
  });

  it('a single failure does not block others and still fails the release', async () => {
    const h = harness({}, (post) =>
      post.metadata.slug === 'alpha'
        ? { status: 500, body: { success: false, error: 'boom' } }
        : post.metadata.slug === 'gamma'
          ? { status: 403, body: { success: false, error: 'Only the plugin author' } }
          : { status: 200, body: { success: true, data: { version: '1.0.0', status: 'approved' } } },
    );
    h.plugin('alpha');
    h.plugin('beta');
    h.plugin('gamma');

    const summary = await run(h.options());

    expect(summary.published.map((s) => s.split('@')[0])).toEqual(['beta']);
    expect(summary.failed).toEqual(['alpha']);
    expect(summary.forbidden).toEqual(['gamma']);
    expect(summary.exitCode).toBe(1);
  });

  it('exits non-zero when every upload fails', async () => {
    const h = harness({}, () => ({ status: 500, body: { success: false, error: 'boom' } }));
    h.plugin('alpha');
    h.plugin('beta');

    const summary = await run(h.options());

    expect(summary.failed).toEqual(['alpha', 'beta']);
    expect(summary.exitCode).toBe(1);
  });

  it('fails the run when every candidate is refused (403): a publish that did not happen must be visible', async () => {
    const h = harness({}, () => ({
      status: 403,
      body: { success: false, error: 'Only the plugin author can update' },
    }));
    h.plugin('alpha');

    const summary = await run(h.options());

    expect(summary.forbidden).toEqual(['alpha']);
    expect(summary.failed).toEqual([]);
    expect(summary.exitCode).toBe(1);
    // 这条流水线就是为了发布：一个都没发出去，运行不能是绿的
    expect(h.log.lines.join('\n')).toMatch(/::error::1 个插件被市场拒绝（403），没有发布/);
  });
});

// ─── 上传的内容 ─────────────────────────────────────────────────────────

describe('what gets uploaded', () => {
  it('sends the same metadata mapping as the main-repo release script', () => {
    const pkg: PluginPackage = {
      name: 'xbrowser-plugin-demo',
      version: '1.2.3',
      description: 'desc',
      author: { name: 'Package Author' },
      license: 'Apache-2.0',
      keywords: ['kw'],
      xbrowser: {
        slug: 'demo',
        author: 'Meta Author',
        tags: ['tag'],
        sites: ['example.com'],
        commands: ['run', 'check'],
        repositoryUrl: 'https://repo.example',
        homepageUrl: 'https://home.example',
        npmPackage: 'xbrowser-plugin-demo',
        seoDescription: 'seo text',
      },
    };
    expect(buildMetadata(pkg)).toEqual({
      name: 'demo',
      slug: 'demo',
      version: '1.2.3',
      description: 'desc',
      author: 'Package Author',
      license: 'Apache-2.0',
      tags: ['tag'],
      sites: ['example.com'],
      commands: ['run', 'check'],
      repositoryUrl: 'https://repo.example',
      homepageUrl: 'https://home.example',
      npmPackage: 'xbrowser-plugin-demo',
      seoDescription: 'seo text',
      storageType: 'r2',
    });
  });

  it('falls back to the xbrowser.author / keywords / UNLICENSED when package.json lacks the fields', () => {
    const pkg: PluginPackage = {
      version: '1.0.0',
      keywords: ['kw'],
      xbrowser: { slug: 'demo', author: 'Meta Author' },
    };
    expect(buildMetadata(pkg)).toMatchObject({
      name: 'demo',
      slug: 'demo',
      author: 'Meta Author',
      license: 'UNLICENSED',
      tags: ['kw'],
    });
    expect(buildMetadata({ version: '1.0.0', xbrowser: { slug: 'demo' } }).author).toBe('Unknown');
  });

  it('uploads a multipart body to /api/plugins/publish with a sha256 checksum of the tarball', async () => {
    const h = harness();
    h.plugin('alpha', { version: '1.2.3', extra: {
      'MARKET_DESCRIPTION.md': '# First plugin',
      'CHANGELOG.md': '# Changes\n\n## [1.2.3]\n\n- New command\n\n## [1.2.2]\n\n- Old command',
    } });

    await run(h.options());

    const post = h.registry.posts[0];
    expect(post.metadata.readme).toBe('# First plugin');
    expect(post.metadata.changelog).toBe('[1.2.3]\n\n- New command');
    expect(post.url).toBe('https://market.test/api/plugins/publish');
    expect(post.authorization).toBe(`Bearer ${TOKEN}`);
    expect(post.fileName).toBe('alpha-1.2.3.tar.gz');
    expect(post.metadata).toMatchObject({ slug: 'alpha', version: '1.2.3' });
    expect(post.checksum).toBe(`sha256-${await sha256Hex(post.bytes)}`);
    expect(post.bytes.length).toBeGreaterThan(0);
  });

  it('excludes local dependencies, credentials and environment files at any depth', async () => {
    const h = harness();
    h.plugin('alpha', {
      extra: {
        '.DS_Store': 'junk',
        'src/.DS_Store': 'junk',
        '.env': 'local',
        'src/.envrc': 'local',
        'src/.env.production': 'local',
        'src/.npmrc': 'local',
        'src/auth.json': '{}',
        'src/private.pem': 'local',
        'src/helper.ts': 'export const helper = 1;\n',
        '.git/config': '[core]\n',
        'node_modules/dep/index.js': 'module.exports = 1;\n',
        'node_modules/@scope/kit/package.json': '{}\n',
      },
    });
    // pnpm 的形态：node_modules 里是指向别处的符号链接
    mkdirSync(join(h.dir, 'elsewhere'), { recursive: true });
    writeFileSync(join(h.dir, 'elsewhere', 'index.js'), 'module.exports = 2;\n');
    symlinkSync('../../../elsewhere', join(h.dir, 'plugins', 'alpha', 'node_modules', 'linked'), 'dir');

    await run(h.options());

    const tarball = join(h.dir, 'uploaded.tar.gz');
    writeFileSync(tarball, h.registry.posts[0].bytes);
    const entries = await listTar(tarball);

    expect(entries).toEqual(
      expect.arrayContaining([
        'index.ts',
        'package.json',
        'README.md',
        'CHANGELOG.md',
        'MARKET_DESCRIPTION.md',
        'LICENSE',
        'src/helper.ts',
      ]),
    );
    expect(components(entries)).not.toContain('node_modules');
    expect(components(entries)).not.toContain('.git');
    expect(components(entries)).not.toContain('.DS_Store');
    for (const name of ['.env', '.envrc', '.env.production', '.npmrc', 'auth.json', 'private.pem']) {
      expect(components(entries)).not.toContain(name);
    }
  });

  it('builds the tarball under tmpDir and removes it after uploading', async () => {
    const dir = makeTmp();
    workDir = dir;
    makePlugin(dir, 'alpha');
    const tmpDir = join(dir, 'tmp');
    mkdirSync(tmpDir);
    let seenDuringUpload: string[] = ['the upload never happened'];
    const registry = createFakeRegistry({}, () => {
      // 上传的那一刻，临时包应当还在 tmpDir 里
      seenDuringUpload = readdirSync(tmpDir);
      return { status: 200, body: { success: true, data: { version: '1.0.0' } } };
    });

    await run({
      pluginsDir: join(dir, 'plugins'),
      url: 'https://market.test',
      token: TOKEN,
      fetchImpl: registry.fetch,
      tmpDir,
    });

    expect(registry.posts).toHaveLength(1);
    expect(seenDuringUpload).toEqual([
      expect.stringMatching(/^xbrowser-alpha-1\.0\.0-\d+\.tar\.gz$/),
    ]);
    expect(readdirSync(tmpDir)).toEqual([]);
  });
});

// ─── 参数解析 ───────────────────────────────────────────────────────────

describe('parseArgs', () => {
  it('reads --only, --dry-run and --help', () => {
    expect(parseArgs([])).toEqual({ only: [], dryRun: false, help: false });
    expect(parseArgs(['--only', 'a,b'])).toEqual({ only: ['a', 'b'], dryRun: false, help: false });
    expect(parseArgs(['--only=a'])).toEqual({ only: ['a'], dryRun: false, help: false });
    expect(parseArgs(['--dry-run'])).toEqual({ only: [], dryRun: true, help: false });
    expect(parseArgs(['--help'])).toEqual({ only: [], dryRun: false, help: true });
  });

  it('reports a missing value or an unknown flag instead of ignoring it', () => {
    expect(String(parseArgs(['--only']).error)).toMatch(/--only/);
    expect(String(parseArgs(['--bogus']).error)).toMatch(/--bogus/);
  });

  it('defaults to https://xbrowser.dev as the marketplace', () => {
    expect(DEFAULT_MARKETPLACE_URL).toBe('https://xbrowser.dev');
    expect(DEFAULT_PLUGINS_DIR).toBe(join(ROOT, 'plugins'));
  });
});

// ─── 命令行端到端 ───────────────────────────────────────────────────────

describe('the command line', () => {
  let server: FakeServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  it('exits 1 with ::error::缺少 XBROWSER_MARKETPLACE_TOKEN when the token is missing', async () => {
    const result = await runCli([], {});
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('::error::缺少 XBROWSER_MARKETPLACE_TOKEN');
  });

  it('rejects an unknown flag instead of silently running', async () => {
    const result = await runCli(['--bogus'], {});
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('--bogus');
  });

  it('--help prints the usage and exits 0', async () => {
    const result = await runCli(['--help'], {});
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('--only');
    expect(result.stdout).toContain('--dry-run');
  });

  it('publishes only the plugin named by --only and exits 0', async () => {
    const target = firstPublishable();
    server = await startFakeServer();
    const result = await runCli(['--only', target.slug], {
      XBROWSER_MARKETPLACE_TOKEN: 'dummy-cli-token',
      XBROWSER_MARKETPLACE_URL: server.url,
    });

    expect(result.code).toBe(0);
    expect(server.gets).toEqual([`/api/plugins/${target.slug}`]);
    expect(server.posts).toHaveLength(1);
    expect(server.posts[0].path).toBe('/api/plugins/publish');
    expect(server.posts[0].authorization).toBe('Bearer dummy-cli-token');
    const body = server.posts[0].body.toString('latin1');
    expect(body).toContain('name="metadata"');
    expect(body).toContain(`filename="${target.slug}-${target.version}.tar.gz"`);
    expect(body).toContain('name="checksum"');
    expect(result.stdout).toContain(`published: ${target.slug}@${target.version}`);
    expect(`${result.stdout}\n${result.stderr}`).not.toContain('dummy-cli-token');
  });

  it('XBROWSER_PUBLISH_ONLY and XBROWSER_PUBLISH_DRY_RUN do the same as the flags, without uploading', async () => {
    const target = firstPublishable();
    server = await startFakeServer();
    const result = await runCli([], {
      XBROWSER_MARKETPLACE_TOKEN: 'dummy-cli-token',
      XBROWSER_MARKETPLACE_URL: server.url,
      XBROWSER_PUBLISH_ONLY: target.slug,
      XBROWSER_PUBLISH_DRY_RUN: '1',
    });

    expect(result.code).toBe(0);
    expect(server.gets).toEqual([`/api/plugins/${target.slug}`]);
    expect(server.posts).toHaveLength(0);
    expect(result.stdout).toContain('dry-run');
    expect(result.stdout).toContain(`会发 ${target.slug}：新上架 → ${target.version}`);
  });

  it('--only with a slug that is not on disk exits 1 without uploading', async () => {
    server = await startFakeServer();
    const result = await runCli(['--only', 'no-such-plugin-xyz'], {
      XBROWSER_MARKETPLACE_TOKEN: 'dummy-cli-token',
      XBROWSER_MARKETPLACE_URL: server.url,
    });

    expect(result.code).toBe(1);
    expect(server.posts).toHaveLength(0);
    expect(result.stderr).toContain('::error::');
    expect(result.stderr).toContain('no-such-plugin-xyz');
  });

  it('redacts the token when the market echoes it back', async () => {
    const target = firstPublishable();
    server = await startFakeServer({}, { echoTokenOnPublish: true });
    const result = await runCli(['--only', target.slug], {
      XBROWSER_MARKETPLACE_TOKEN: 'dummy-cli-token',
      XBROWSER_MARKETPLACE_URL: server.url,
    });

    expect(result.code).toBe(1);
    expect(server.posts).toHaveLength(1);
    expect(result.stderr).toContain('上架失败');
    expect(`${result.stdout}\n${result.stderr}`).not.toContain('dummy-cli-token');
  });

  it('does not upload when the market version cannot be determined', async () => {
    const target = firstPublishable();
    const result = await runCli(['--only', target.slug], {
      XBROWSER_MARKETPLACE_TOKEN: 'dummy-cli-token',
      // 没人监听的端口：连接被拒
      XBROWSER_MARKETPLACE_URL: 'http://127.0.0.1:1',
    });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('查不到线上版本');
    expect(result.stderr).not.toContain('上架失败');
    expect(`${result.stdout}\n${result.stderr}`).not.toContain('dummy-cli-token');
  });
});

describe('release monitoring', () => {
  it('reconciles paged legacy entries without exposing other authors or writing to the queue', async () => {
    const h = harness();
    h.plugin('legacy');
    h.plugin('retired');
    const result = await run(h.options({
      checkReviewQueue: true, verifyPublic: true, verifyOnly: true,
      fetchImpl: async (input, init) => {
        const url = new URL(String(input));
        if (!url.pathname.startsWith('/api/admin/')) return h.registry.fetch(input, init);
        expect(init?.method ?? 'GET').toBe('GET');
        expect(init?.redirect).toBe('error');
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer ' + TOKEN);
        const status = url.searchParams.get('status');
        const slugs = status === 'pending' ? ['unrelated', 'legacy'] : status === 'removed' ? ['retired'] : [];
        const slug = slugs[Number(url.searchParams.get('page')) - 1];
        const items = slug ? [{ slug, status, version: '1.0.0', rejectReason: 'private details' }] : [];
        return jsonResponse(200, { success: true, data: { items, total: slugs.length } });
      },
    }));
    expect(result.historical).toEqual({ pending: 1, rejected: 0, removed: 1 });
    expect(result.exitCode).toBe(0);
    expect(h.registry.posts).toHaveLength(0);
    expect(h.log.lines.join(' ')).not.toMatch(/unrelated|private details|legacy|retired/);
  });

  it('keeps verification read-only and reports a missing version as unverified', async () => {
    const h = harness();
    h.plugin('new');
    const summary = await run(h.options({ verifyOnly: true }));
    expect(summary.unverified).toEqual(['new@1.0.0']);
    expect(summary.exitCode).toBe(1);
    expect(h.registry.posts).toHaveLength(0);
  });

  it('does not post when the review queue is inaccessible', async () => {
    const h = harness();
    h.plugin('new');
    await expect(run(h.options({ checkReviewQueue: true }))).rejects.toThrow('HTTP 404');
    expect(h.registry.posts).toHaveLength(0);
  });

  it('checks existing submissions once and respects moderation even on a public 404', async () => {
    const h = harness({ waiting: '0.9.0' });
    const items = [
      { slug: 'waiting', status: 'pending', version: '1.0.0' },
      { slug: 'deleted', status: 'removed', version: '0.9.0' },
      { slug: 'declined', status: 'rejected', version: '1.0.0' },
      { slug: 'corrected', status: 'rejected', version: '0.9.0' },
    ];
    for (const { slug } of items) h.plugin(slug);
    let reads = 0;
    const result = await run(h.options({
      fetchImpl: async (input, init) => {
        if (!String(input).endsWith('/mine')) return h.registry.fetch(input, init);
        reads++;
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer ' + TOKEN);
        expect(init?.redirect).toBe('error');
        return jsonResponse(200, { success: true, data: { items, total: items.length } });
      },
    }));
    expect(reads).toBe(1);
    expect(result).toMatchObject({ exitCode: 0, awaiting: ['waiting@1.0.0'], removed: ['deleted@1.0.0'],
      rejected: ['declined@1.0.0'], wouldPublish: ['corrected@1.0.0'] });
    expect(h.registry.posts).toHaveLength(1);
  });

  it('stops before posting when the author list is incomplete', async () => {
    const h = harness();
    h.plugin('first');
    await expect(run(h.options({
      fetchImpl: async (input, init) => String(input).endsWith('/mine')
        ? jsonResponse(200, { success: true, data: { items: [], total: 1 } })
        : h.registry.fetch(input, init),
    }))).rejects.toThrow('记录不完整');
    expect(h.registry.posts).toHaveLength(0);
  });

  it('paces reads and uploads, verifies approved versions anonymously and leaves pending ones alone', async () => {
    const live: Record<string, string> = { unchanged: '1.0.0' };
    const h = harness(live, post => {
      const { slug, version } = post.metadata;
      if (slug === 'approved') live.approved = String(version);
      const status = slug === 'approved' ? 'approved' : 'pending';
      return { status: 201, body: { success: true, data: { slug, version, status } } };
    });
    for (const slug of ['approved', 'pending', 'unchanged']) h.plugin(slug);
    const waits: number[] = [];
    const methods: string[] = [];
    const summary = await run(h.options({
      verifyPublic: true,
      wait: async ms => { waits.push(ms); },
      fetchImpl: async (input, init) => {
        const method = init?.method ?? 'GET';
        methods.push(method);
        expect(new Headers(init?.headers).has('authorization')).toBe(method === 'POST' || String(input).endsWith('/mine'));
        return h.registry.fetch(input, init);
      },
    }));
    expect(methods).toEqual(['GET', 'GET', 'POST', 'GET', 'POST', 'GET', 'GET']);
    expect(waits).toEqual([800, 800, 800, 800, 800, 800]);
    expect(summary).toMatchObject({
      exitCode: 0, verified: ['approved@1.0.0'], pending: ['pending@1.0.0'], unverified: [],
    });
    expect(h.log.lines.join('\n')).toContain('verified=1 pending=1 skipped=1');
    expect(h.log.lines.join('\n')).not.toContain(TOKEN);
  });

  it('waits for stale public versions without repeating an upload', async () => {
    const live = { first: '0.9.0' };
    const h = harness(live);
    h.plugin('first');
    const summary = await run(h.options({
      verifyPublic: true,
      wait: async ms => { if (ms === 65_000) live.first = '1.0.0'; },
    }));
    expect(h.registry.posts).toHaveLength(1);
    expect(h.registry.gets).toHaveLength(3);
    expect(summary.verified).toEqual(['first@1.0.0']);
    expect(summary.exitCode).toBe(0);
  });

  it('fails if an accepted release never becomes public, without retrying the POST', async () => {
    const h = harness();
    h.plugin('first');
    const summary = await run(h.options({ verifyPublic: true }));
    expect(h.registry.posts).toHaveLength(1);
    expect(h.registry.gets).toHaveLength(4);
    expect(summary.unverified).toEqual(['first@1.0.0']);
    expect(summary.verified).toEqual([]);
    expect(summary.exitCode).toBe(1);
  });

  it.each([
    { slug: 'other', version: '1.0.0', status: 'approved' },
    { slug: 'first', version: '2.0.0', status: 'pending' },
    { slug: 'first', version: '1.0.0', status: 'rejected' },
  ])('rejects an inconsistent receipt %o', async data => {
    const h = harness({}, () => ({ status: 201, body: { success: true, data } }));
    h.plugin('first');
    const summary = await run(h.options({ verifyPublic: true }));
    expect(summary.published).toEqual([]);
    expect(summary.failed).toEqual(['first']);
    expect(summary.exitCode).toBe(1);
    expect(h.registry.posts).toHaveLength(1);
  });

  it('reports the dry run separately and never submits or verifies a preview', async () => {
    const h = harness();
    h.plugin('first');
    const summary = await run(h.options({ verifyPublic: true, dryRun: true, token: undefined }));
    expect(summary.exitCode).toBe(0);
    expect(h.registry.posts).toHaveLength(0);
    expect(h.registry.gets).toHaveLength(1);
    expect(h.log.lines.join('\n')).toContain('dryRun=true checked=1 planned=1 submitted=0 verified=0');
  });
});

describe('release boundaries', () => {
  it('keeps both bridges on the same publication path as other plugins', () => {
    const h = harness();
    h.plugin('chrome-bridge');
    h.plugin('login-bridge');
    h.plugin('example');
    expect(findPublishablePlugins(join(h.dir, 'plugins')).map(c => c.slug)).toEqual(['chrome-bridge', 'example', 'login-bridge']);
  });

  it('dry runs can read public versions without credentials',async()=>{
    const h=harness();
    h.plugin('first');
    const summary=await run(h.options({dryRun:true,token:''}));
    expect(summary.exitCode).toBe(0);
    expect(summary.wouldPublish).toEqual(['first@1.0.0']);
    expect(h.registry.posts).toHaveLength(0);
  });

  it.each([{}, { version: '' }, {slug:'x', version:'bad'}, {slug:'different', version:'1.0.0'}])(
    'treats an incomplete or mismatched 200 as an unknown version: %o', async data=>{
      const lookup=await lookupRemote('x',{url:'https://market.test',fetchImpl:async()=>Response.json({success:true,data})});
      expect(lookup).toMatchObject({ok:false,notFound:false,version:null});
    }
  );

  it.each([false, true])('rejects empty material, stale changelogs and missing attribution, dryRun=%s', async dryRun => {
    const h = harness();
    h.plugin('blank', { extra: { 'MARKET_DESCRIPTION.md': ' \n' } });
    h.plugin('empty', { extra: { LICENSE: '' } });
    h.plugin('stale', { extra: { 'CHANGELOG.md': '## [0.1.0]\n- Old' } });
    h.plugin('header', { extra: { 'CHANGELOG.md': '## [1.0.0]\n\n## [0.1.0]\n- Old' } });
    h.plugin('unlicensed', { pkg: { license: 'UNLICENSED' } });
    h.plugin('port', { pkg: { license: '(MIT AND Apache-2.0)' }, extra: { LICENSE: 'MIT License\nApache License' } });
    const summary = await run(h.options({ dryRun }));
    expect(summary.exitCode).toBe(1);
    expect(summary.failed).toEqual(['blank', 'empty', 'header', 'port', 'stale', 'unlicensed']);
    expect(summary.wouldPublish).toEqual([]);
    expect(h.registry.posts).toHaveLength(0);
  });

  it('refuses incomplete documentation even during a dry run',async()=>{
    const h=harness();
    h.plugin('first',{extra:{'xbrowser-commands.json':'[]'}});
    const summary=await run(h.options({dryRun:true}));
    expect(summary.exitCode).toBe(1);
    expect(summary.failed).toEqual(['first']);
    expect(summary.wouldPublish).toEqual([]);
  });
});
