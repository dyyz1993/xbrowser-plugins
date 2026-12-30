#!/usr/bin/env node
/**
 * 插件上架脚本：比版本号，本地 > 线上的插件自动 publish 到 marketplace。
 *
 * 用法：
 *   XBROWSER_MARKETPLACE_TOKEN=xxx node scripts/publish-plugins.mjs [--only <slug>[,<slug>…]] [--dry-run]
 *
 * 环境变量：
 *   XBROWSER_MARKETPLACE_TOKEN   实际发布时必填。只从这个环境变量读，不会出现在任何输出里
 *   XBROWSER_MARKETPLACE_URL     市场地址，默认 https://xbrowser.dev
 *   XBROWSER_PUBLISH_ONLY        同 --only
 *   XBROWSER_PUBLISH_DRY_RUN=1   同 --dry-run
 *   XBROWSER_VERIFY_PUBLICATION=1 核对审核状态和已通过版本的公开可见性
 *
 * 来历：从 dyyz1993/xbrowser 的 scripts/release/publish-plugins.mjs 移植。插件的
 * 正身在本仓库的 plugins/ 下，合并进 master 就上架（.github/workflows/
 * publish-marketplace.yml），不再跟着 CLI 发版走。
 *
 * 行为：
 * - 遍历 plugins/ 下各目录的 package.json；有 xbrowser.slug 且同目录有
 *   CHANGELOG.md / MARKET_DESCRIPTION.md / LICENSE 三件套的才算可上架插件
 *   （shared 这类内部目录不发）
 * - 查询、上传和回查共享市场请求限额；本地 > 线上、或者市场没有这个插件（404）才发
 * - 线上版本查不到（网络错误、非 404 的错误响应）的不发：不知道线上是几，
 *   就不冒降级或重传的风险。这种插件记为 unknown，本次运行以非零退出
 * - 上传串行，单个失败不阻塞其他；出现失败或被拒（403）时非零退出
 * - --dry-run 只打印会发哪些、跳过哪些、为什么，不上传
 * - 只用 Node 内置模块和系统 tar，不需要装依赖
 */
import { readdirSync, readFileSync, existsSync, lstatSync, realpathSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);

export const DEFAULT_MARKETPLACE_URL = 'https://xbrowser.dev';
export const REQUIRED_MARKET_FILES = ['CHANGELOG.md', 'MARKET_DESCRIPTION.md', 'LICENSE'];
// pnpm install 会在每个插件目录下生成 node_modules（里面是指向别处的符号链接），
// 这些是本机的安装产物，不能进发布包
export const TAR_EXCLUDES = ['node_modules', '.git', '.DS_Store', '.env*', '.npmrc', '.yarnrc*', '*.key', '*.pem', 'auth.json', '.xbrowser', '.xcli', 'coverage', '*.tgz', '*.tar.gz'];
export const DEFAULT_PLUGINS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugins');

const TOKEN_ENV = 'XBROWSER_MARKETPLACE_TOKEN';
// 单次请求的上限：市场卡住时别把整个 job 拖到 timeout-minutes
const HTTP_TIMEOUT_MS = 60_000;
const USAGE = `用法：node scripts/publish-plugins.mjs [--only <slug>[,<slug>…]] [--dry-run] [--help]

  --only <slug>[,<slug>…]   只处理点名的插件（也可用环境变量 XBROWSER_PUBLISH_ONLY）
  --dry-run                 只打印会发哪些、跳过哪些、为什么，不上传（XBROWSER_PUBLISH_DRY_RUN=1）
  --help                    打印这份用法

令牌只从环境变量 ${TOKEN_ENV} 读。市场地址默认 ${DEFAULT_MARKETPLACE_URL}，可用 XBROWSER_MARKETPLACE_URL 覆盖。`;

/** 有 slug 且同目录有三件套，才允许上架。 */
export function isPublishable(dir, pkg) {
  if (!pkg.xbrowser?.slug) return false;
  return REQUIRED_MARKET_FILES.every((f) => existsSync(join(dir, f)));
}

/** Match the stable versions accepted by the marketplace's release form and review API. */
function isReleaseVersion(version) {
  return typeof version === 'string' && /^(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})$/.test(version);
}

export function versionGt(a, b) {
  if (!isReleaseVersion(a) || !isReleaseVersion(b)) return false;
  const next = a.split('.').map(Number);
  const previous = b.split('.').map(Number);
  const index = next.findIndex((n, i) => n !== previous[i]);
  return index >= 0 && next[index] > previous[index];
}

/** `--only a,b` / `XBROWSER_PUBLISH_ONLY=a,b` → ['a', 'b']：去掉首尾空白和空项，去重。 */
export function parseOnly(value) {
  const raw = Array.isArray(value) ? value.join(',') : value;
  if (!raw) return [];
  const out = [];
  for (const part of String(raw).split(',')) {
    const slug = part.trim();
    if (slug && !out.includes(slug)) out.push(slug);
  }
  return out;
}

/** 把文本里每一处令牌换成 ***。所有输出都要过这一道。 */
export function redact(text, token) {
  const s = String(text);
  return token ? s.split(token).join('***') : s;
}

function flatten(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function compareSlug(a, b) {
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

function scanPluginsDir(pluginsDir) {
  const candidates = [];
  const unpublishable = [];
  const broken = [];
  for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(pluginsDir, entry.name);
    const pkgPath = join(dir, 'package.json');
    if (!existsSync(pkgPath)) continue;
    let pkg;
    try {
      pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    } catch {
      broken.push(entry.name);
      continue;
    }
    if (!pkg || typeof pkg !== 'object') {
      broken.push(entry.name);
      continue;
    }
    const slug = pkg.xbrowser?.slug;
    if (!slug) continue;
    const missing = REQUIRED_MARKET_FILES.filter((f) => !existsSync(join(dir, f)));
    if (missing.length) {
      unpublishable.push({ name: entry.name, slug, missing });
      continue;
    }
    candidates.push({ name: entry.name, dir, pkg, slug, version: pkg.version });
  }
  candidates.sort(compareSlug);
  return { candidates, unpublishable, broken };
}

/** 可上架的插件，按 slug 排序。 */
export function findPublishablePlugins(pluginsDir) {
  return scanPluginsDir(pluginsDir).candidates;
}

/**
 * 查线上版本。404 只代表没有公开版本，正式上传前还要核对作者记录；
 * 其余失败（网络错误、别的状态码）= 不知道线上是几，不当作新上架。
 */
export async function lookupRemote(slug, { url, fetchImpl = globalThis.fetch }) {
  try {
    const res = await fetchImpl(`${url}/api/plugins/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      redirect: 'error',
    });
    if (res.status === 404) {
      return { ok: false, status: 404, version: null, notFound: true };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, version: null, notFound: false, error: `HTTP ${res.status}` };
    }
    const body = await res.json();
    if (body?.success !== true) {
      return {
        ok: false,
        status: res.status,
        version: null,
        notFound: false,
        error: flatten(body?.error) || `HTTP ${res.status}`,
      };
    }
    const version = body?.data?.version;
    if (!isReleaseVersion(version) || body.data.slug !== slug) {
      return { ok: false, status: res.status, version: null, notFound: false, error: '市场未返回匹配的版本信息' };
    }
    return { ok: true, status: res.status, version, notFound: false };
  } catch (e) {
    const code = e?.cause?.code;
    return {
      ok: false,
      status: null,
      version: null,
      notFound: false,
      error: code ? `${flatten(e?.message ?? e)} (${code})` : flatten(e?.message ?? e) || 'request failed',
    };
  }
}

// Public 404s also cover pending, rejected and removed releases. Query the
// authenticated author view once before the first write. Never log its body.
async function authorReleases(url, token, fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(url + '/api/plugins/mine', {
    headers: { Authorization: `Bearer ${token}` },
    redirect: 'error',
    signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`无法核对作者发布记录 (HTTP ${res.status})，停止上传`);
  const body = await res.json().catch(() => null);
  const items = body?.data?.items;
  if (body?.success !== true || !Array.isArray(items) || items.length !== body.data.total) {
    throw new Error('作者发布记录不完整，停止上传');
  }
  const releases = new Map();
  for (const item of items) {
    if (!item?.slug || releases.has(item.slug) ||
        !['pending', 'rejected', 'removed', 'approved'].includes(item.status)) {
      throw new Error('作者发布记录异常，停止上传');
    }
    releases.set(item.slug, { version: item.version, status: item.status });
  }
  return releases;
}

// Older releases can belong to a different publishing identity. Read only
// non-public states with the existing marketplace publisher's permissions.
// Keep no author data, rejection reasons or records outside this release.
async function reviewQueue(url, token, selected, own, beforeRequest, fetchImpl = globalThis.fetch) {
  const wanted = new Set(selected.map(item => item.slug));
  const held = new Map();
  for (const status of ['pending', 'rejected', 'removed']) {
    const seen = new Set();
    let total;
    for (let page = 1; ; page++) {
      await beforeRequest();
      const res = await fetchImpl(`${url}/api/admin/plugins/pending?status=${status}&page=${page}&limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
        redirect: 'error',
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`无法核对历史审核记录 (HTTP ${res.status})，停止上传`);
      const body = await res.json().catch(() => null);
      const data = body?.data;
      if (body?.success !== true || !Array.isArray(data?.items) || !Number.isSafeInteger(data.total) ||
          data.total < 0 || (page > 1 && total !== data.total) || (!data.items.length && data.total)) {
        throw new Error('审核记录分页不完整，停止上传');
      }
      total = data.total;
      for (const item of data.items) {
        if (!item?.slug || item.status !== status || seen.has(item.slug)) {
          throw new Error('审核记录不一致，停止上传');
        }
        seen.add(item.slug);
        if (!wanted.has(item.slug) || own.has(item.slug)) continue;
        if (held.has(item.slug)) throw new Error('审核状态变更，停止上传');
        held.set(item.slug, { status, version: item.version });
      }
      if (seen.size === total) break;
      if (seen.size > total) throw new Error('审核记录数量异常，停止上传');
    }
  }
  return held;
}

/** 发不发、为什么。 */
export function decide(candidate, remote) {
  if (!isReleaseVersion(candidate.version) || (remote.version != null && !isReleaseVersion(remote.version))) {
    return { action: 'unknown', reason: '版本号格式不正确' };
  }
  const { version } = candidate;
  if (remote.ok && remote.version != null) {
    return versionGt(version, remote.version)
      ? { action: 'publish', reason: `线上 ${remote.version} → ${version}` }
      : { action: 'skip', reason: `本地 ${version}，线上 ${remote.version}，不高于线上` };
  }
  if (!remote.ok && remote.notFound && remote.status === 404) return { action: 'publish', reason: `新上架 → ${version}` };
  return { action: 'unknown', reason: `查不到线上版本（${remote.error ?? '原因未知'}）` };
}

// The token-bearing process must never import a plugin or execute a generator.
export function readCommandDocs(dir, pkg) {
  const file = join(dir, 'xbrowser-commands.json');
  const docs = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : pkg.xbrowser?.commandsDocs;
  const commands = pkg.xbrowser?.commands;
  if (!Array.isArray(commands) || !commands.length || new Set(commands).size !== commands.length ||
      !Array.isArray(docs) || docs.length !== commands.length ||
      docs.some(doc => typeof doc?.description !== 'string' || !doc.description.trim()) ||
      !commands.every(name => docs.some(doc => doc.name === name))) {
    throw new Error('命令文档缺失或与 xbrowser.commands 不匹配，请检查 xbrowser-commands.json 或 xbrowser.commandsDocs');
  }
  return docs;
}

/** Read only the material we can ship with this release. Never run plugin code here. */
export function readMarketMaterials(dir, pkg) {
  if (!isReleaseVersion(pkg.version)) throw new Error('发布需要 1.0.0 格式的稳定版本号');
  function read(name) {
    const file = join(dir, name);
    if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) throw new Error(name + ' 必须是插件目录中的普通文件');
    const text = readFileSync(file, 'utf8').trim();
    if (!text) throw new Error(name + ' 不能为空');
    return text;
  }
  const license = pkg.xbrowser?.license || pkg.license;
  if (typeof license !== 'string' || !license.trim() || license.trim().toUpperCase() === 'UNLICENSED') {
    throw new Error('请在 package.json 中声明发布授权');
  }
  const terms = read('LICENSE');
  // The monorepo's mixed-license ports ship both licenses and an attribution notice.
  if (license === '(MIT AND Apache-2.0)') {
    if (!terms.includes('MIT License') || !terms.includes('Apache License') || !read('NOTICE').includes('Apache')) {
      throw new Error('混合授权插件需要在 LICENSE 中保留两份许可，并在 NOTICE 中注明上游来源');
    }
  }
  const readme = read('MARKET_DESCRIPTION.md');
  const sections = read('CHANGELOG.md').split(/^##[ \t]+/m).slice(1);
  const current = sections.find(section => section.match(/^\[?v?(\d+\.\d+\.\d+)\]?([ \t\r\n]|$)/)?.[1] === pkg.version);
  if (!current || !current.split('\n').slice(1).join('\n').trim()) {
    throw new Error('请在 CHANGELOG.md 添加 ## [' + pkg.version + '] 和本版本的变更内容');
  }
  return { readme, changelog: current.trim().slice(0, 5000) };
}

/** 与原脚本相同的字段映射。 */
export function buildMetadata(pkg) {
  const meta = pkg.xbrowser ?? {};
  const authorName = typeof pkg.author === 'string'
    ? pkg.author
    : pkg.author?.name || meta.author || 'Unknown';

  return {
    name: meta.slug || pkg.name,
    slug: meta.slug,
    version: pkg.version,
    description: pkg.description || '',
    author: authorName,
    license: meta.license || pkg.license || 'UNLICENSED',
    tags: meta.tags || pkg.keywords || [],
    sites: meta.sites || [],
    commands: meta.commands || [],
    ...(meta.repositoryUrl || (typeof pkg.repository === 'object' ? pkg.repository?.url : undefined)
      ? { repositoryUrl: meta.repositoryUrl || pkg.repository?.url }
      : {}),
    ...(meta.homepageUrl || (typeof pkg.homepage === 'object' ? pkg.homepage?.url : undefined)
      ? { homepageUrl: meta.homepageUrl || pkg.homepage?.url }
      : {}),
    ...(meta.npmPackage ? { npmPackage: meta.npmPackage } : {}),
    ...(meta.seoDescription ? { seoDescription: meta.seoDescription } : {}),
    storageType: 'r2',
  };
}

/** tar 打包插件目录（排除 node_modules / .git / .DS_Store），返回临时文件路径。 */
export async function createTarball(directory, slug, version, { tmpDir = tmpdir() } = {}) {
  if (!/^[a-z0-9_-]+$/.test(slug) || !isReleaseVersion(version)) throw new Error('Invalid plugin slug or version');
  const file = join(tmpDir, `xbrowser-${slug}-${version}-${Date.now()}.tar.gz`);
  await execFile('tar', [
    ...TAR_EXCLUDES.map((pattern) => `--exclude=${pattern}`),
    '-czf', file,
    '-C', directory,
    '.',
  ]);
  return file;
}

/** 上传一个插件；临时包在 finally 里删掉。失败时抛出的 Error 带 status。 */
export async function publishOne(candidate, { url, token, fetchImpl = globalThis.fetch, tmpDir }) {
  const { dir, pkg, slug, version } = candidate;
  readCommandDocs(dir, pkg);
  const materials = readMarketMaterials(dir, pkg);
  const tarball = await createTarball(dir, slug, version, { tmpDir });
  try {
    const tarBuf = readFileSync(tarball);
    const metadata = { ...buildMetadata(pkg), ...materials };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('files', new Blob([tarBuf], { type: 'application/gzip' }), `${slug}-${version}.tar.gz`);
    form.append('checksum', `sha256-${createHash('sha256').update(tarBuf).digest('hex')}`);

    const res = await fetchImpl(`${url}/api/plugins/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      redirect: 'error',
    });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = null; }
    if (!res.ok || !body?.success) {
      // 原样交给调用方去脱敏、截断——先截断可能把令牌截掉一半，反而漏出来
      const err = new Error(`HTTP ${res.status}: ${flatten(body?.error || text) || '(空响应)'}`);
      err.status = res.status;
      throw err;
    }
    return body.data || {};
  } finally {
    rmSync(tarball, { force: true });
  }
}

function makeLogger(log, token) {
  const emit = (method) => (...args) => log[method](...args.map((arg) => redact(arg, token)));
  return { log: emit('log'), error: emit('error') };
}

/**
 * 主流程。纯逻辑之外的东西（市场地址、fetch、日志、临时目录）都能注入，测试靠这个
 * 不发真实请求。返回汇总，exitCode 给调用方。
 */
export async function run(options = {}) {
  const {
    pluginsDir = DEFAULT_PLUGINS_DIR,
    url = DEFAULT_MARKETPLACE_URL,
    token,
    only = [],
    dryRun = false,
    verifyPublic = false,
    checkReviewQueue = false,
    verifyOnly = false,
    wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
    fetchImpl,
    log = console,
    tmpDir = tmpdir(),
  } = options;
  // 预演只读公开版本信息，不需要发布令牌。
  if (!token && !dryRun) throw new Error(`缺少 ${TOKEN_ENV}`);
  const registry = String(url).replace(/\/+$/, '');
  const out = makeLogger(log, token);
  // The marketplace accepts 100 requests/minute per client. Leave headroom
  // for other traffic and start each request timeout only after the wait.
  let first = true;
  const beforeRequest = async () => {
    if (!first) await wait(800);
    first = false;
  };
  const lookup = async slug => {
    await beforeRequest();
    return lookupRemote(slug, { url: registry, fetchImpl });
  };

  const { candidates, unpublishable, broken } = scanPluginsDir(pluginsDir);
  if (broken.length) out.error(`::warning::package.json 解析失败，跳过：${broken.join(', ')}`);
  if (candidates.length === 0) {
    out.error(`::warning::${pluginsDir} 下没有可上架的插件（要有 xbrowser.slug 和 ${REQUIRED_MARKET_FILES.join(' / ')})`);
  }
  if (dryRun && unpublishable.length) {
    out.log(`[dry-run] 不算候选（有 xbrowser.slug 但缺三件套，${unpublishable.length} 个）：${unpublishable.map((u) => `${u.name}（缺 ${u.missing.join('、')}）`).join('，')}`);
  }

  // --only：只处理点名的；点名了却找不到或不可上架的，记下来让运行失败
  const wanted = parseOnly(only);
  const notFound = [];
  let selected = candidates;
  if (wanted.length) {
    selected = wanted.flatMap((slug) => {
      const hit = candidates.find((c) => c.slug === slug);
      if (hit) return [hit];
      const half = unpublishable.find((u) => u.slug === slug);
      notFound.push(half ? `${slug}（缺 ${half.missing.join('、')}）` : `${slug}（${pluginsDir} 下没有可上架的这个插件）`);
      return [];
    });
    if (notFound.length) out.error(`::error::--only 点名的插件找不到或不可上架：${notFound.join('，')}`);
  }
  const notFoundSlugs = wanted.filter((slug) => !selected.some((c) => c.slug === slug));

  const approved = new Map();
  let releases;
  let held = new Map();

  const summary = {
    dryRun: Boolean(dryRun),
    wouldPublish: [],
    published: [],
    pending: [],
    historical: { pending: 0, rejected: 0, removed: 0 },
    awaiting: [],
    removed: [],
    rejected: [],
    verified: [],
    unverified: [],
    skipped: [],
    unknown: [],
    failed: [],
    forbidden: [],
    notFound: notFoundSlugs,
    exitCode: 0,
  };

  for (const candidate of selected) {
    const { slug } = candidate;
    const remote = await lookup(slug);
    const { action, reason } = decide(candidate, remote);

    if (action === 'publish') {
      try {
        readCommandDocs(candidate.dir, candidate.pkg);
        readMarketMaterials(candidate.dir, candidate.pkg);
      } catch (e) {
        summary.failed.push(slug);
        out.error('::error::' + slug + ' ' + e.message);
        continue;
      }
    }
    if (action === 'skip') {
      summary.skipped.push(`${slug}@${candidate.version}（线上 ${remote.version}）`);
      out.log(`跳过 ${slug}：${reason}`);
    } else if (action === 'unknown') {
      summary.unknown.push(`${slug}（${remote.error ?? '原因未知'}）`);
      out.error(`::error::${slug} ${reason}，不发`);
    } else {
      if (!dryRun) {
        if (!releases) {
          await beforeRequest();
          releases = await authorReleases(registry, token, fetchImpl);
          if (checkReviewQueue) {
            held = await reviewQueue(registry, token, selected, releases, beforeRequest, fetchImpl);
          }
        }
        const existing = held.get(slug);
        if (existing) {
          if (existing.status !== 'removed' && existing.version !== candidate.version) {
            summary.unknown.push(slug);
            out.error(`::error::${slug} 历史记录版本不同，需要原作者核对`);
          } else {
            summary.historical[existing.status]++;
          }
          continue;
        }
        const own = releases.get(slug);
        if (own) {
          const id = slug + '@' + candidate.version;
          if (own.status === 'removed' || (own.status === 'rejected' && !versionGt(candidate.version, own.version))) {
            summary[own.status].push(id);
            out.log(`保留审核决定，跳过 ${id} (${own.status})`);
            continue;
          }
          if (own.status === 'pending' && own.version === candidate.version) {
            summary.awaiting.push(id);
            out.log(`已在审核中，跳过 ${id}`);
            continue;
          }
          if (own.status === 'pending' || !versionGt(candidate.version, own.version)) {
            summary.unknown.push(slug);
            out.error(`::error::${slug} 存在其他待审版本或公开版本与作者记录不一致，停止该项上传`);
            continue;
          }
        }
      }
      summary.wouldPublish.push(`${slug}@${candidate.version}`);
      if (verifyOnly && !dryRun) {
        summary.unverified.push(slug + '@' + candidate.version);
        continue;
      }
      if (dryRun) {
        out.log(`[dry-run] 会发 ${slug}：${reason}`);
        continue;
      }
      out.log(`↑ ${slug}: ${reason}`);
      try {
        await beforeRequest();
        const result = await publishOne(candidate, {
          url: registry,
          token,
          fetchImpl,
          tmpDir,
        });
        if (verifyPublic) {
          if (result.slug !== slug || result.version !== candidate.version ||
              !['approved', 'pending'].includes(result.status)) {
            throw new Error('发布回执中的插件、版本或审核状态与预期不符，请人工核对');
          }
          if (result.status === 'approved') approved.set(slug, candidate.version);
          else summary.pending.push(slug + '@' + candidate.version);
        }
        summary.published.push(
          `${slug}@${result.version || candidate.version}${result.status ? `(${result.status})` : ''}`,
        );
      } catch (e) {
        // 403 = 线上条目属其他作者（Only the plugin author）——权限边界，非流水线问题
        out.error(`::warning::${slug} 上架失败：${redact(e?.message ?? e, token).slice(0, 200)}`);
        if (e?.status === 403) summary.forbidden.push(slug);
        else summary.failed.push(slug);
      }
    }
  }

  // Public detail responses may be cached for 60s or 300s. Only repeat
  // anonymous GETs for stale entries. Never resubmit a release on a read error.
  for (const delay of [0, 65_000, 245_000]) {
    if (!approved.size) break;
    if (delay) await wait(delay);
    for (const [slug, version] of approved) {
      const current = await lookup(slug);
      if (current.ok && current.version === version) {
        summary.verified.push(slug + '@' + version);
        approved.delete(slug);
      }
    }
  }
  for (const [slug, version] of approved) {
    summary.unverified.push(slug + '@' + version);
    out.error('::error::市场未确认公开版本 ' + slug + '@' + version);
  }

  // 单个上传失败也要在 Actions 里显示失败，汇总中保留已成功的版本。
  // 被市场拒绝（403）和别的失败一样算——原脚本把全 403 当成功，运行绿着什么都没发。
  // 另外两种也判失败：有插件的线上版本没查到（unknown），或 --only 点错了名字。
  const notPublished = summary.failed.length + summary.forbidden.length;
  if (
    notPublished > 0 ||
    summary.unverified.length > 0 ||
    summary.unknown.length > 0 ||
    summary.notFound.length > 0
  ) {
    summary.exitCode = 1;
  }

  if (verifyPublic) {
    // Only validated slugs and versions belong in Actions annotations.
    // Do not copy API errors or headers into the release report.
    out.log(`::notice title=Marketplace release::dryRun=${summary.dryRun} checked=${selected.length} ` +
      `planned=${summary.wouldPublish.length} submitted=${summary.published.length} ` +
      `verified=${summary.verified.length} pending=${summary.pending.length} skipped=${summary.skipped.length} ` +
      `awaiting=${summary.awaiting.length} rejected=${summary.rejected.length} removed=${summary.removed.length} ` +
      `verifyOnly=${Boolean(verifyOnly)} historicalPending=${summary.historical.pending} ` +
      `historicalRejected=${summary.historical.rejected} historicalRemoved=${summary.historical.removed} ` +
      `failed=${summary.failed.length} forbidden=${summary.forbidden.length} unknown=${summary.unknown.length} ` +
      `unverified=${summary.unverified.length} missing=${summary.notFound.length}`);
    for (const key of dryRun ? ['wouldPublish'] : ['pending', 'verified', 'unverified', 'awaiting', 'rejected', 'removed']) {
      const versions = summary[key].filter(item => /^[a-z0-9_-]+@\d+\.\d+\.\d+$/.test(item));
      if (versions.length) out.log(`::notice title=Marketplace ${key}::${versions.join(', ')}`);
    }
  }
  const list = (items) => (items.length ? items.join(', ') : '（无）');
  out.log('');
  out.log('=== 插件上架汇总 ===');
  if (summary.dryRun) {
    out.log('dry-run：只是预览，没有上传任何东西');
    out.log(`would publish: ${summary.wouldPublish.join('; ') || '（无）'}`);
  } else {
    out.log(`published: ${list(summary.published)}`);
  }
  out.log(`skipped:   ${summary.skipped.join('; ') || '（无）'}`);
  if (summary.unknown.length) out.log(`unknown:   ${summary.unknown.join('; ')}`);
  out.log(`failed:    ${list(summary.failed)}`);
  out.log(`forbidden: ${summary.forbidden.length ? summary.forbidden.join(', ') : '（无）'}（其他作者条目，需原作者/管理员更新）`);
  if (summary.notFound.length) out.log(`not found: ${summary.notFound.join(', ')}（--only 点名，但没有可上架的目录）`);
  // 被拒的要在 Actions 页面上显眼：这类运行判失败
  if (summary.forbidden.length) {
    out.log(`::error::${summary.forbidden.length} 个插件被市场拒绝（403），没有发布`);
  }

  return summary;
}

/** 命令行参数。不认识的参数、--only 后面没有值，都记在 error 里。 */
export function parseArgs(argv) {
  const result = { only: [], dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      result.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      result.help = true;
    } else if (arg.startsWith('--only=')) {
      result.only.push(...parseOnly(arg.slice('--only='.length)));
    } else if (arg === '--only') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        result.error = '--only 后面要跟插件 slug，用逗号分隔';
        return result;
      }
      result.only.push(...parseOnly(value));
      i += 1;
    } else {
      result.error = `不认识的参数：${arg}`;
      return result;
    }
  }
  return result;
}

function isTruthy(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase());
}

/** 环境变量 + 参数 → run() 的选项。命令行参数优先于环境变量。 */
export function resolveOptions(env, argv) {
  const args = parseArgs(argv);
  return {
    pluginsDir: DEFAULT_PLUGINS_DIR,
    url: env.XBROWSER_MARKETPLACE_URL || DEFAULT_MARKETPLACE_URL,
    token: env[TOKEN_ENV],
    only: args.only.length ? args.only : parseOnly(env.XBROWSER_PUBLISH_ONLY),
    dryRun: args.dryRun || isTruthy(env.XBROWSER_PUBLISH_DRY_RUN),
    verifyPublic: isTruthy(env.XBROWSER_VERIFY_PUBLICATION),
    verifyOnly: isTruthy(env.XBROWSER_VERIFY_ONLY),
    checkReviewQueue: isTruthy(env.XBROWSER_CHECK_REVIEW_QUEUE),
    help: args.help,
    error: args.error,
  };
}

function isEntryPoint() {
  const entry = process.argv[1];
  if (!entry) return false;
  const self = fileURLToPath(import.meta.url);
  try {
    return realpathSync(entry) === realpathSync(self);
  } catch {
    return resolve(entry) === resolve(self);
  }
}

async function main() {
  const opts = resolveOptions(process.env, process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  if (opts.error) {
    console.error(`::error::${opts.error}`);
    console.error(USAGE);
    return 2;
  }
  if (!opts.token && !opts.dryRun) {
    console.error(`::error::缺少 ${TOKEN_ENV}`);
    return 1;
  }
  try {
    const summary = await run(opts);
    return summary.exitCode;
  } catch (e) {
    console.error(`::error::${redact(flatten(e?.message ?? e), opts.token).slice(0, 300)}`);
    return 1;
  }
}

if (isEntryPoint()) {
  // 用 exitCode 而不是 process.exit()：让 stdout 写完再退出
  main().then(
    (code) => { process.exitCode = code; },
    (e) => {
      console.error(`::error::${flatten(e?.message ?? e).slice(0, 300)}`);
      process.exitCode = 1;
    },
  );
}
