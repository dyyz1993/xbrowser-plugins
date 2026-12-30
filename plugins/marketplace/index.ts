import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod/v4';
import type { CommandContext, XCLIAPI } from '@dyyz1993/xcli-core';
import { fail, ok } from '@dyyz1993/xcli-core';

const execFileAsync = promisify(execFile);
const DEFAULT_REGISTRY = 'https://xbrowser.dev';
const TOKEN_STORAGE_KEY = 'marketplace_token';
const EXCLUDES = [
  'node_modules', '.git', '.DS_Store', '.env', '.env.*', '.npmrc', '.yarnrc*',
  '*.tgz', '*.tar.gz', '*.key', '*.pem', 'auth.json', '.xbrowser', '.xcli', 'coverage',
];

interface StoredToken {
  token: string;
  baseUrl: string;
  savedAt: number;
}

const manifest = z.object({
  name: z.string(),
  version: z.string().regex(/^(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})$/),
  description: z.string().optional(),
  author: z.union([z.string(), z.object({ name: z.string().optional() })]).optional(),
  license: z.string().optional(),
  homepage: z.union([z.string(), z.object({ url: z.string().optional() })]).optional(),
  repository: z.union([z.string(), z.object({ url: z.string().optional() })]).optional(),
  keywords: z.array(z.string()).optional(),
  xbrowser: z.object({
    slug: z.string().regex(/^[a-z0-9_-]+$/),
    name: z.string().optional(),
    description: z.string().optional(),
    author: z.string().optional(),
    license: z.string().optional(),
    tags: z.array(z.string()).optional(),
    site: z.string().optional(),
    sites: z.array(z.string()).optional(),
    commands: z.array(z.string().trim().min(1)).min(1),
    commandsDocs: z.unknown().optional(),
    homepageUrl: z.string().optional(),
    repositoryUrl: z.string().optional(),
    seoDescription: z.string().optional(),
    changelog: z.string().optional(),
  }),
});

function environmentRegistry(): string {
  return (process.env.XBROWSER_MARKETPLACE_URL || DEFAULT_REGISTRY).replace(/\/+$/, '');
}

function registryUrl(ctx: CommandContext, override?: string): string {
  const config = ctx.config as { registry?: string } | undefined;
  return (override || config?.registry || environmentRegistry()).replace(/\/+$/, '');
}

async function getToken(ctx: CommandContext, registry: string): Promise<string | undefined> {
  if (registry === environmentRegistry() && process.env.XBROWSER_MARKETPLACE_TOKEN) {
    return process.env.XBROWSER_MARKETPLACE_TOKEN;
  }
  const stored = await ctx.storage.get<StoredToken>(TOKEN_STORAGE_KEY);
  return stored?.baseUrl?.replace(/\/+$/, '') === registry ? stored.token : undefined;
}

async function readManifest(directory: string) {
  const pkg = manifest.parse(JSON.parse(await readFile(join(directory, 'package.json'), 'utf8')));
  const meta = pkg.xbrowser;
  let docs: unknown = meta.commandsDocs;
  try {
    docs = JSON.parse(await readFile(join(directory, 'xbrowser-commands.json'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const parsed = z.array(z.object({
    name: z.string().trim().min(1), description: z.string().trim().min(1),
  })).safeParse(docs);
  if (!parsed.success || meta.commands.some(name => !parsed.data.some(doc => doc.name === name))) {
    throw new Error('请在 xbrowser-commands.json 或 xbrowser.commandsDocs 中为每个命令补充说明');
  }
  return pkg;
}

async function createTarball(directory: string) {
  const { stdout } = await execFileAsync('tar', [
    ...EXCLUDES.map(pattern => `--exclude=${pattern}`), '-czf', '-', '-C', directory, '.',
  ], { encoding: 'buffer', maxBuffer: 10 * 1024 * 1024 });
  return new Uint8Array(stdout);
}

function httpLink(input?: string | { url?: string }): string | undefined {
  const url = (typeof input === 'string' ? input : input?.url)?.replace(/^git\+/, '');
  return url && /^https?:\/\//.test(url) ? url : undefined;
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.text();
  let result: { success?: boolean; data?: T; error?: string; message?: string };
  try {
    result = JSON.parse(body) as typeof result;
  } catch {
    throw new Error(`Marketplace 返回了无法解析的响应（HTTP ${response.status}）`);
  }
  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || result.error || `Marketplace 请求失败（HTTP ${response.status}）`);
  }
  return result.data;
}

interface Profile {
  username?: string;
}

function verifyToken(token: string, registry: string) {
  return request<Profile>(`${registry}/api/auth/verify`, { headers: { Authorization: `Bearer ${token}` } });
}

function failure(error: unknown) {
  return fail(error instanceof Error ? error.message : String(error));
}

const registryOption = z.string().optional().describe('Marketplace 地址，默认 https://xbrowser.dev');
const loginResult = z.object({ loggedIn: z.boolean(), username: z.string().optional() });

export default function marketplacePlugin(xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'marketplace',
    url: DEFAULT_REGISTRY,
    description: 'XBrowser Marketplace authenticated publishing',
    requiresLogin: false,
  });

  site.command('login', {
    description: '验证并保存市场令牌，或使用邮箱和环境变量中的密码登录',
    scope: 'cli',
    parameters: z.object({
      token: z.string().optional().describe('已有令牌，优先使用环境变量 XBROWSER_MARKETPLACE_TOKEN'),
      email: z.string().optional().describe('登录邮箱，密码通过 XBROWSER_MARKETPLACE_PASSWORD 提供'),
      registry: registryOption,
    }),
    examples: [
      { cmd: 'xbrowser marketplace login', description: '验证并保存环境变量中的令牌' },
      { cmd: 'xbrowser marketplace login --email you@example.com', description: '使用邮箱和环境变量中的密码登录' },
    ],
    result: loginResult,
    handler: async (params, ctx) => {
      const registry = registryUrl(ctx, params.registry);
      const useEnv = registry === environmentRegistry();
      try {
        let token = params.token;
        let profile: Profile;
        if (params.email && !token) {
          const password = useEnv && process.env.XBROWSER_MARKETPLACE_PASSWORD;
          if (!password) return fail('请为当前市场设置 XBROWSER_MARKETPLACE_PASSWORD 和对应的 XBROWSER_MARKETPLACE_URL');
          const data = await request<{ token: string; profile: Profile }>(`${registry}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: params.email, password }),
          });
          if (!data.token) return fail('市场未返回登录令牌');
          token = data.token;
          profile = data.profile;
        } else {
          token ||= useEnv ? process.env.XBROWSER_MARKETPLACE_TOKEN : undefined;
          if (!token) return fail('请为当前市场设置 XBROWSER_MARKETPLACE_TOKEN，或用 --email 和密码登录');
          profile = await verifyToken(token, registry);
        }
        await ctx.storage.set<StoredToken>(TOKEN_STORAGE_KEY, { token, baseUrl: registry, savedAt: Date.now() });
        return ok({ loggedIn: true, username: profile.username }, [`已登录 Marketplace ${registry}`]);
      } catch (error) {
        return failure(error);
      }
    },
  });

  site.command('status', {
    description: '查看 Marketplace 登录状态',
    scope: 'cli',
    parameters: z.object({ registry: registryOption }),
    examples: [
      { cmd: 'xbrowser marketplace status', description: '检查当前市场的令牌是否有效' },
    ],
    result: loginResult,
    handler: async (params, ctx) => {
      const registry = registryUrl(ctx, params.registry);
      const token = await getToken(ctx, registry);
      if (!token) return ok({ loggedIn: false }, ['请先执行 xbrowser marketplace login']);
      try {
        const profile = await verifyToken(token, registry);
        return ok({ loggedIn: true, username: profile.username }, ['Marketplace 令牌有效']);
      } catch (error) {
        return ok({ loggedIn: false }, [error instanceof Error ? error.message : String(error)]);
      }
    },
  });

  site.command('publish', {
    description: '打包插件目录并提交到市场审核',
    scope: 'cli',
    loginRequired: 'required',
    parameters: z.object({
      directory: z.string().describe('插件目录'),
      registry: registryOption,
      changelog: z.string().optional().describe('版本更新说明'),
    }),
    examples: [
      { cmd: 'xbrowser marketplace publish --directory ./demo-hello', description: '提交新插件或更新版本' },
    ],
    result: z.object({ slug: z.string(), version: z.string(), status: z.string() }),
    handler: async (params, ctx) => {
      const registry = registryUrl(ctx, params.registry);
      const token = await getToken(ctx, registry);
      if (!token) return fail('未登录 Marketplace，请先执行 xbrowser marketplace login');
      try {
        const directory = resolve(ctx.cwd, params.directory);
        const pkg = await readManifest(directory);
        const meta = pkg.xbrowser;
        const archive = await createTarball(directory);
        const metadata = {
          name: meta.name || meta.slug, slug: meta.slug, version: pkg.version,
          description: pkg.description || meta.description,
          author: (typeof pkg.author === 'string' ? pkg.author : pkg.author?.name) || meta.author,
          license: pkg.license || meta.license,
          tags: meta.tags || pkg.keywords || [],
          sites: meta.sites ?? (meta.site ? [meta.site] : []),
          commands: meta.commands,
          repositoryUrl: httpLink(meta.repositoryUrl || pkg.repository),
          homepageUrl: httpLink(meta.homepageUrl || pkg.homepage),
          seoDescription: meta.seoDescription,
          changelog: params.changelog || meta.changelog,
          storageType: 'r2',
        };
        const form = new FormData();
        form.set('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.set('files', new Blob([archive], { type: 'application/gzip' }), `${meta.slug}-${pkg.version}.tar.gz`);
        form.set('checksum', `sha256-${createHash('sha256').update(archive).digest('hex')}`);
        const data = await request<{ slug: string; version: string; status: string }>(
          `${registry}/api/plugins/publish`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form },
        );
        return ok({ slug: data.slug, version: data.version, status: data.status }, ['已提交到 Marketplace']);
      } catch (error) {
        return failure(error);
      }
    },
  });
}
