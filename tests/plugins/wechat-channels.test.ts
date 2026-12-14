import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { createWindow } = require('@mixmark-io/domino') as {
  createWindow: (html: string, url?: string) => { document: Document };
};

const execFileSyncMock = vi.fn((..._args: unknown[]): unknown => '');
const spawnMock = vi.fn((..._args: unknown[]) => ({ unref: vi.fn() }));

vi.mock('node:child_process', () => ({
  execFileSync: (...args: unknown[]) => execFileSyncMock(...args),
  spawn: (...args: unknown[]) => spawnMock(...args),
}));

import plugin, {
  __setSleeperForTests,
  diffNewItems,
  isChannelsAuthedUrl,
  readSaveResult,
  sanitizeTitle,
} from '../../plugins/wechat-channels/index.ts';

const mockSite = { command: vi.fn((..._args: unknown[]) => {}), login: vi.fn(), logout: vi.fn() };
const mockXCLI = { createSite: vi.fn((_def: unknown) => mockSite) };

function getHandler(name: string): (params: Record<string, unknown>, ctx: Record<string, unknown>) => Promise<unknown> {
  const call = mockSite.command.mock.calls.find((c: unknown[]) => c[0] === name);
  if (!call) throw new Error(`${name} not registered`);
  return (call[1] as { handler: (p: Record<string, unknown>, c: Record<string, unknown>) => Promise<unknown> }).handler;
}

interface FakeBridgeOptions {
  running?: boolean;
  clients?: unknown[];
  tabId?: number;
  accountUrl?: string;
  redirectTo?: string;
  accountId?: string | null;
  accountName?: string | null;
  draftsBefore?: string[];
  draftsAfter?: string[];
  blockedFirstLoad?: boolean;
  blockedAfterRefresh?: boolean;
  uploadErrors?: string[];
  buttonCovered?: boolean;
  /** 第几次点击保存草稿才真正发出 post_draft 请求（1=首次成功，2=首次漏点重试成功，99=一直不发） */
  saveSucceedsOnAttempt?: number;
  postDraftStatus?: number;
  postDraftResp?: string;
  staleGotoOnce?: boolean;
  /** 视频标注下拉选中后显示的文本 */
  markTagSelected?: string;
  /** 合集下拉选中后显示的文本 */
  collectionSelected?: string;
  /** draft 命令请求加入的合集名（mock 用它判断 found） */
  collectionRequested?: string;
  /** 合集下拉里可见的合集名单 */
  collectionNames?: string[];
  /** 封面确认后弹窗是否已关闭 */
  coverDialogClosed?: boolean;
}

interface RecordedCall {
  kind: 'cli' | 'cdp' | 'eval' | 'status';
  url?: string;
  cmd?: string;
  method?: string;
  args?: unknown;
}

/**
 * 搭一套完全隔离的假桥接 + 假 CLI：不连 9347，不碰真 Chrome。
 * 路由插件发出的每条 CLI 命令与 HTTP /status /exec 请求，同时记录调用顺序供断言。
 */
function installFakeEnv(opts: FakeBridgeOptions = {}) {
  const cfg = {
    running: true,
    clients: [{ id: 'ext-1' }],
    tabId: 885262293,
    accountUrl: 'https://channels.weixin.qq.com/platform/',
    accountId: 'sphuwgjkmznvDFO',
    accountName: '小雅和泓泓',
    draftsBefore: ['旧草稿一条 2026年12月14日 11:15'],
    draftsAfter: [
      '第1集 机器人逃跑了 小雅和泓泓 2026年12月14日 12:33',
      '旧草稿一条 2026年12月14日 11:15',
    ],
    blockedFirstLoad: false,
    blockedAfterRefresh: false,
    uploadErrors: [] as string[],
    buttonCovered: false,
    saveSucceedsOnAttempt: 1,
    postDraftStatus: 200,
    postDraftResp: JSON.stringify({ errCode: 0, data: { objectId: 'export/obj-123', baseResp: { errcode: 0 } } }),
    staleGotoOnce: false,
    markTagSelected: '含AI生成内容',
    collectionSelected: '小学英语一年级',
    collectionRequested: '小学英语一年级',
    collectionNames: ['小学英语一年级'],
    coverDialogClosed: true,
    ...opts,
  };

  const calls: RecordedCall[] = [];
  let currentUrl = cfg.accountUrl;
  let refreshed = false;
  let staleThrown = false;
  let fileSet = false;
  let uploadPolls = 0;
  let hooked = false;
  let clickAttempts = 0;
  const xhrLogs: Array<{ m: string; u: string; st: number; ms: number; resp: string }> = [];
  let saveDone = false;

  execFileSyncMock.mockImplementation((...callArgs: unknown[]) => {
    const bin = String(callArgs[0]);
    const args = callArgs[1] as string[];
    expect(bin).toBe('xbrowser');
    calls.push({ kind: 'cli', args });
    if (args[0] === 'goto') {
      if (cfg.staleGotoOnce && !staleThrown) {
        staleThrown = true;
        throw Object.assign(new Error('goto failed'), { stderr: 'No tab with id: 999' });
      }
      currentUrl = cfg.redirectTo || args[1];
      return 'ok\n';
    }
    if (args[0] === 'session' && args[1] === 'close') return 'closed\n';
    if (args[0] === 'refresh') {
      refreshed = true;
      return 'refreshed\n';
    }
    if (args[0] === 'chrome-bridge' && args[1] === 'tabs') {
      if (!cfg.tabId) return '无任务标签页\n';
      return `id: ${cfg.tabId}\n  title: 微信视频号助手\n  url: ${currentUrl}\n`;
    }
    if (args[0] === 'chrome-bridge' && args[1] === 'task') return 'ok\n';
    if (args[0] === 'chrome-bridge' && args[1] === 'revive') {
      cfg.clients = [{ id: 'ext-revived' }];
      return 'revived\n';
    }
    throw new Error(`未预期的 CLI 调用: ${args.join(' ')}`);
  });

  globalThis.fetch = vi.fn(async (rawUrl: string | URL, init?: RequestInit) => {
    const url = String(rawUrl);
    if (url.endsWith('/status')) {
      calls.push({ kind: 'status', url });
      return new Response(JSON.stringify({ running: cfg.running, clients: cfg.clients }), { status: 200 });
    }
    if (url.endsWith('/exec')) {
      const body = JSON.parse(String(init?.body || '{}')) as { cmd: string; args: Record<string, unknown> };
      if (body.cmd === 'cdp') {
        const method = String(body.args.method);
        calls.push({ kind: 'cdp', url, method, args: body.args.params });
        if (method === 'Runtime.evaluate') {
          return new Response(JSON.stringify({ ok: true, data: { ok: true, data: { result: { objectId: 'obj-file-1' } } } }), { status: 200 });
        }
        if (method === 'DOM.setFileInputFiles') {
          fileSet = true;
          return new Response(JSON.stringify({ ok: true, data: { ok: true } }), { status: 200 });
        }
        if (method === 'Input.dispatchMouseEvent') {
          const params = body.args.params as { type: string };
          if (params.type === 'mouseReleased') {
            clickAttempts += 1;
            if (clickAttempts >= cfg.saveSucceedsOnAttempt) {
              xhrLogs.push({
                m: 'POST',
                u: '/micro/content/cgi-bin/mmfinderassistant-bin/post/post_draft',
                st: cfg.postDraftStatus,
                ms: 1200,
                resp: cfg.postDraftResp,
              });
              saveDone = true;
            }
          }
          return new Response(JSON.stringify({ ok: true, data: { ok: true } }), { status: 200 });
        }
        return new Response(JSON.stringify({ ok: true, data: { ok: true } }), { status: 200 });
      }
      if (body.cmd === 'evaluate') {
        const expr = String(body.args.expression || '');
        calls.push({ kind: 'eval', url, args: expr.slice(0, 400) });
        let value: unknown;

        if (expr.includes('视频号ID')) {
          value = { url: currentUrl, id: cfg.accountId, name: cfg.accountName };
        } else if (expr.includes('.post-draft-item')) {
          const items = saveDone ? cfg.draftsAfter : cfg.draftsBefore;
          value = { url: currentUrl, items, count: items.length, loaded: true };
        } else if (expr.includes('暂时无法使用该功能')) {
          const blocked = refreshed ? cfg.blockedAfterRefresh : cfg.blockedFirstLoad;
          value = { url: currentUrl, hasShadow: true, file: !blocked, save: !blocked, blocked };
        } else if (expr.includes('封面预览')) {
          uploadPolls += 1;
          const done = fileSet && uploadPolls >= 2;
          value = {
            hasCover: done,
            saveDisabled: !done,
            errors: done ? cfg.uploadErrors : [],
            progress: done ? [] : ['50%'],
            area: done ? '封面预览' : '上传中 50%',
          };
        } else if (expr.includes("execCommand('insertText'")) {
          // 从表达式里抽出 desc / title 字面量以复原真实长度
          const descMatch = expr.match(/const desc = ("(?:\\.|[^"])*");/);
          const titleMatch = expr.match(/setter\.call\(ti, ("(?:\\.|[^"])*")\)/);
          const desc = descMatch ? (JSON.parse(descMatch[1]) as string) : '';
          const title = titleMatch ? (JSON.parse(titleMatch[1]) as string) : '';
          value = { descLen: desc.length, title };
        } else if (expr.includes('XMLHttpRequest.prototype.open')) {
          hooked = true;
          value = { hooked: 2 };
        } else if (expr.includes('post_draft')) {
          let draftIdx = -1;
          for (let i = xhrLogs.length - 1; i >= 0; i--) {
            if (/\/post\/post_draft(\?|$)/.test(xhrLogs[i].u)) {
              draftIdx = i;
              break;
            }
          }
          value = { hooked: hooked ? 2 : 0, total: xhrLogs.length, draftIdx, draft: draftIdx >= 0 ? xhrLogs[draftIdx] : null };
        } else if (expr.includes('scrollIntoView') && expr.includes('.post-with-mark-tag')) {
          value = { ok: true };
        } else if (expr.includes('mark-tag-option')) {
          value = { found: true, x: 1280, y: 690 };
        } else if (expr.includes('.post-with-mark-tag') && expr.includes('getBoundingClientRect')) {
          value = { x: 900, y: 700 };
        } else if (expr.includes('.post-with-mark-tag') && expr.includes('select-display') && expr.includes('textContent')) {
          value = { t: cfg.markTagSelected };
        } else if (expr.includes('.post-album-wrap') && expr.includes('option-item')) {
          value = { found: cfg.collectionNames.includes(cfg.collectionRequested), names: cfg.collectionNames, x: 1280, y: 500 };
        } else if (expr.includes('.post-album-wrap') && expr.includes('post-album-display') && expr.includes('textContent')) {
          value = { t: cfg.collectionSelected };
        } else if (expr.includes('确认')) {
          // 「确认」按钮查找（封面裁剪就绪等待）
          value = { ready: true };
        } else if (expr.includes('edit-btn')) {
          value = { x: 960, y: 300 };
        } else if (expr.includes('直接编辑')) {
          value = { found: true, x: 1318, y: 307 };
        } else if (expr.includes('single-cover-uploader-wrap')) {
          value = { ready: true };
        } else if (expr.includes('编辑个人主页卡片') || expr.includes('编辑分享卡片')) {
          // 传 coverDialogClosed 控制封面确认后的核对结果
          value = { closed: cfg.coverDialogClosed };
        } else if (expr.includes('scrollIntoView')) {
          value = { ok: true };
        } else if (expr.includes('elementFromPoint')) {
          value = { x: 420, y: 680, on: !cfg.buttonCovered };
        } else if (expr.includes('location.href')) {
          value = { url: currentUrl };
        } else {
          throw new Error(`未识别的页面表达式: ${expr.slice(0, 160)}`);
        }

        return new Response(JSON.stringify({ ok: true, data: { ok: true, value: JSON.stringify(value) } }), { status: 200 });
      }
      throw new Error(`未预期的 bridge cmd: ${body.cmd}`);
    }
    throw new Error(`未预期的 URL: ${url}`);
  }) as never;

  return { calls, state: () => ({ currentUrl, refreshed, fileSet, clickAttempts, saveDone }) };
}

let tmpDir: string;
let sampleVideo: string;
let sampleTxt: string;
let sampleCover: string;
const realFetch = globalThis.fetch;

beforeAll(() => {
  tmpDir = mkdtempSync(path.join(os.tmpdir(), 'xb-wechat-channels-test-'));
  sampleVideo = path.join(tmpDir, 'ep05.mp4');
  sampleTxt = path.join(tmpDir, 'note.txt');
  sampleCover = path.join(tmpDir, 'cover_3x4.jpg');
  writeFileSync(sampleVideo, Buffer.alloc(1024, 1));
  writeFileSync(sampleTxt, 'not a video');
  writeFileSync(sampleCover, Buffer.alloc(64, 2));
});

afterAll(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  __setSleeperForTests(async () => {});
  plugin(mockXCLI as never);
});

afterEach(() => {
  globalThis.fetch = realFetch;
  __setSleeperForTests();
  vi.unstubAllEnvs();
});

describe('wechat-channels pure helpers', () => {
  it('sanitizeTitle strips disallowed punctuation and keeps allowed symbols within 30 chars', () => {
    expect(sanitizeTitle('机器人逃跑了！小雅、泓泓，快追—#标签')).toBe('机器人逃跑了 小雅 泓泓 快追 标签');
    expect(sanitizeTitle('《小雅跟泓泓》：“快看？+100% 25℃”')).toBe('《小雅跟泓泓》：“快看？+100% 25℃”');
    expect(Array.from(sanitizeTitle('一'.repeat(40))).length).toBe(30);
  });

  it('readSaveResult accepts errCode 0 + baseResp 0 and rejects non-zero / HTTP errors', () => {
    const okRes = readSaveResult({
      m: 'POST',
      u: '/post/post_draft',
      st: 200,
      ms: 1100,
      resp: JSON.stringify({ errCode: 0, data: { objectId: 'export/abc', baseResp: { errcode: 0 } } }),
    });
    expect(okRes.objectId).toBe('export/abc');

    expect(() =>
      readSaveResult({
        m: 'POST',
        u: '/post/post_draft',
        st: 200,
        ms: 500,
        resp: JSON.stringify({ errCode: 1001, errMsg: '参数错误' }),
      }),
    ).toThrow(/参数错误/);

    expect(() =>
      readSaveResult({
        m: 'POST',
        u: '/post/post_draft',
        st: 200,
        ms: 500,
        resp: JSON.stringify({ errCode: 0, data: { baseResp: { errcode: -1, errmsg: '会话失效' } } }),
      }),
    ).toThrow(/会话失效/);

    expect(() =>
      readSaveResult({ m: 'POST', u: '/post/post_draft', st: 500, ms: 50, resp: 'Internal Error' }),
    ).toThrow(/HTTP 500/);
  });

  it('diffNewItems detects same-minute duplicate drafts while rejecting unchanged lists', () => {
    expect(diffNewItems(['A', 'B'], ['A', 'B'])).toEqual([]);
    expect(diffNewItems(['A'], ['A', 'A'])).toEqual(['A']);
    expect(diffNewItems(['旧1'], ['新1', '旧1'])).toEqual(['新1']);
  });

  it('isChannelsAuthedUrl distinguishes authenticated pages from login pages and external hosts', () => {
    expect(isChannelsAuthedUrl('https://channels.weixin.qq.com/platform/')).toBe(true);
    expect(isChannelsAuthedUrl('https://channels.weixin.qq.com/platform/post/create')).toBe(true);
    expect(isChannelsAuthedUrl('https://channels.weixin.qq.com/login.html')).toBe(false);
    expect(isChannelsAuthedUrl('https://channels.weixin.qq.com/platform/login?from=1')).toBe(false);
    expect(isChannelsAuthedUrl('https://mp.weixin.qq.com/')).toBe(false);
  });
});

describe('wechat-channels registration & isLogin', () => {
  it('registers site with status / drafts / draft commands', () => {
    expect(mockXCLI.createSite).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'wechat-channels',
        requiresLogin: false,
        isLogin: expect.any(Function),
      }),
    );
    const names = mockSite.command.mock.calls.map((c: unknown[]) => c[0]).sort();
    expect(names).toEqual(['draft', 'drafts', 'status']);
  });

  it('isLogin stays silent when bridge is down or task tab is absent', async () => {
    const siteDef = mockXCLI.createSite.mock.calls[0][0] as { isLogin: () => Promise<boolean> };
    globalThis.fetch = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    }) as never;
    expect(await siteDef.isLogin()).toBe(false);

    installFakeEnv({ tabId: 0 });
    expect(await siteDef.isLogin()).toBe(false);

    installFakeEnv({ accountUrl: 'https://channels.weixin.qq.com/login.html' });
    expect(await siteDef.isLogin()).toBe(false);

    installFakeEnv({ accountUrl: 'https://channels.weixin.qq.com/platform/' });
    expect(await siteDef.isLogin()).toBe(true);
  });
});

describe('wechat-channels handlers', () => {
  it('status returns account info and fails when redirected to login page', async () => {
    installFakeEnv();
    const res = (await getHandler('status')({ task: 'wechat-channels' }, { cwd: tmpDir })) as {
      success: boolean;
      data: { loggedIn: boolean; name: string; id: string };
    };
    expect(res.success).toBe(true);
    expect(res.data).toMatchObject({ loggedIn: true, name: '小雅和泓泓', id: 'sphuwgjkmznvDFO' });

    installFakeEnv({ redirectTo: 'https://channels.weixin.qq.com/login.html', accountId: null, accountName: null });
    const bad = (await getHandler('status')({ task: 'wechat-channels' }, { cwd: tmpDir })) as {
      success: boolean;
      message?: string;
    };
    expect(bad.success).toBe(false);
    expect(bad.message).toContain('未登录');
    expect(bad.message).toContain('login.html');

    // 地址没变但首页读不到视频号 ID：同样判未登录，不能报成「超时」
    installFakeEnv({ accountId: null, accountName: null });
    const noId = (await getHandler('status')({ task: 'wechat-channels' }, { cwd: tmpDir })) as {
      success: boolean;
      message?: string;
    };
    expect(noId.success).toBe(false);
    expect(noId.message).toContain('未登录');
  });

  it('drafts returns current draft list', async () => {
    installFakeEnv({ draftsBefore: ['草稿一', '草稿二'] });
    const res = (await getHandler('drafts')({ task: 'wechat-channels' }, { cwd: tmpDir })) as {
      success: boolean;
      data: { count: number; drafts: string[] };
    };
    expect(res.success).toBe(true);
    expect(res.data.count).toBe(2);
    expect(res.data.drafts).toEqual(['草稿一', '草稿二']);
  });

  it('draft rejects missing file, non-video extension, and empty desc without touching bridge', async () => {
    const { calls } = installFakeEnv();
    const h = getHandler('draft');

    const r1 = (await h({ video: 'nope.mp4', desc: 'hello', task: 'wechat-channels', timeout: 30 }, { cwd: tmpDir })) as {
      success: boolean;
      message?: string;
    };
    expect(r1.success).toBe(false);
    expect(r1.message).toContain('找不到视频文件');

    const r2 = (await h({ video: sampleTxt, desc: 'hello', task: 'wechat-channels', timeout: 30 }, { cwd: tmpDir })) as {
      success: boolean;
      message?: string;
    };
    expect(r2.success).toBe(false);
    expect(r2.message).toContain('只收视频文件');

    const r3 = (await h({ video: sampleVideo, desc: '   ', task: 'wechat-channels', timeout: 30 }, { cwd: tmpDir })) as {
      success: boolean;
      message?: string;
    };
    expect(r3.success).toBe(false);
    expect(r3.message).toContain('描述不能为空');

    expect(calls).toHaveLength(0);
  });

  it('draft happy path enables focus emulation, sets file, dispatches mouse click, verifies objectId and count increase', async () => {
    vi.stubEnv('XBROWSER_BRIDGE_HTTP', 'http://127.0.0.1:19447');
    const { calls } = installFakeEnv({
      draftsAfter: [
        '第1集 机器人逃跑了！ 小雅和泓泓学英语 #少儿英语 2026年12月14日 12:33',
        '旧草稿一条 2026年12月14日 11:15',
      ],
    });

    const res = (await getHandler('draft')(
      {
        video: 'ep05.mp4',
        desc: '第1集 机器人逃跑了！\n小雅和泓泓学英语 #少儿英语',
        title: '机器人逃跑了！小雅、泓泓',
        task: 'wechat-channels',
        timeout: 60,
      },
      { cwd: tmpDir },
    )) as {
      success: boolean;
      data: {
        objectId: string;
        title: string;
        draftsBefore: number;
        draftsAfter: number;
        video: { file: string };
      };
    };

    expect(res.success).toBe(true);
    expect(res.data.objectId).toBe('export/obj-123');
    expect(res.data.title).toBe('机器人逃跑了 小雅 泓泓');
    expect(res.data.draftsBefore).toBe(1);
    expect(res.data.draftsAfter).toBe(2);
    expect(res.data.video.file).toBe(sampleVideo);

    // 确认遵循 XBROWSER_BRIDGE_HTTP，没硬编码 9347
    const httpUrls = calls.map((c) => c.url).filter(Boolean);
    expect(httpUrls.length).toBeGreaterThan(0);
    expect(httpUrls.every((u) => u!.startsWith('http://127.0.0.1:19447/'))).toBe(true);

    // 确认先开焦点仿真再写文件，且走的是精准鼠标事件而非 smart-click
    const cdpMethods = calls.filter((c) => c.kind === 'cdp').map((c) => c.method);
    expect(cdpMethods.indexOf('Emulation.setFocusEmulationEnabled')).toBeGreaterThanOrEqual(0);
    expect(cdpMethods.indexOf('Emulation.setFocusEmulationEnabled')).toBeLessThan(cdpMethods.indexOf('DOM.setFileInputFiles'));
    expect(cdpMethods).toContain('Runtime.releaseObjectGroup');
    expect(cdpMethods.filter((m) => m === 'Input.dispatchMouseEvent')).toHaveLength(3);
    expect(calls.some((c) => c.kind === 'cli' && (c.args as string[])[0] === 'smart-click')).toBe(false);
  });

  it('draft recovers from stale task session (No tab with id) by closing and reopening', async () => {
    const { calls } = installFakeEnv({ staleGotoOnce: true });
    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean };

    expect(res.success).toBe(true);
    expect(calls.some((c) => c.kind === 'cli' && (c.args as string[]).slice(0, 2).join(' ') === 'session close')).toBe(true);
  });

  it('draft refreshes once when first load shows blocked placeholder, and fails if still blocked', async () => {
    const env1 = installFakeEnv({ blockedFirstLoad: true, blockedAfterRefresh: false });
    const okRes = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean };
    expect(okRes.success).toBe(true);
    expect(env1.state().refreshed).toBe(true);

    installFakeEnv({ blockedFirstLoad: true, blockedAfterRefresh: true });
    const failRes = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };
    expect(failRes.success).toBe(false);
    expect(failRes.message).toContain('暂时无法使用该功能');
  });

  it('draft retries save click when first click produces no post_draft request', async () => {
    const env = installFakeEnv({ saveSucceedsOnAttempt: 2 });
    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean };

    expect(res.success).toBe(true);
    expect(env.state().clickAttempts).toBe(2);
  });

  it('draft fails closed when button is covered by another element', async () => {
    const { calls } = installFakeEnv({ buttonCovered: true });
    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };

    expect(res.success).toBe(false);
    expect(res.message).toContain('挡住了');
    expect(calls.some((c) => c.kind === 'cdp' && c.method === 'Input.dispatchMouseEvent')).toBe(false);
  });

  it('draft fails closed (no false positive) when draft count does not increase even if an identical old draft exists', async () => {
    const existing = '第1集 机器人逃跑了 小雅和泓泓 2026年12月14日 11:15';
    installFakeEnv({ draftsBefore: [existing], draftsAfter: [existing] });

    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了 小雅和泓泓', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };

    expect(res.success).toBe(false);
    expect(res.message).toContain('条数没有增加');
  });

  it('draft full pipeline: covers + markTag + collection are applied before saving, and reported in result', async () => {
    const { calls } = installFakeEnv({
      draftsAfter: [
        '第1集 机器人逃跑了 小雅和泓泓 2026年12月14日 13:40',
        '旧草稿一条 2026年12月14日 11:15',
      ],
    });
    const res = (await getHandler('draft')(
      {
        video: sampleVideo,
        desc: '第1集 机器人逃跑了 小雅和泓泓 #小雅和泓泓 #少儿英语',
        title: '机器人逃跑了',
        cover: sampleCover,
        coverShare: sampleCover,
        markTag: '含AI生成内容',
        collection: '小学英语一年级',
        task: 'wechat-channels',
        timeout: 60,
      },
      { cwd: tmpDir },
    )) as {
      success: boolean;
      data: { cover3x4?: string; cover4x3?: string; markTag?: string; collection?: string; objectId: string };
    };

    expect(res.success).toBe(true);
    expect(res.data.cover3x4).toBe(sampleCover);
    expect(res.data.cover4x3).toBe(sampleCover);
    expect(res.data.markTag).toBe('含AI生成内容');
    expect(res.data.collection).toBe('小学英语一年级');
    expect(res.data.objectId).toBe('export/obj-123');

    // 封面/标注/合集都在点保存之前完成：视频 1 次 + 两张封面各 1 次 DOM.setFileInputFiles，
    // 且「直接编辑」的选择条点击发生在保存钩子（post_draft）表达式之前
    const setFilesCount = calls.filter((c) => c.kind === 'cdp' && c.method === 'DOM.setFileInputFiles').length;
    expect(setFilesCount).toBe(3);
    const releaseIdx = calls.findIndex((c) => c.kind === 'cdp' && c.method === 'Input.dispatchMouseEvent');
    const saveIdx = calls.findIndex((c) => c.kind === 'eval' && String(c.args).includes('post_draft'));
    expect(releaseIdx).toBeGreaterThan(-1);
    expect(saveIdx).toBeGreaterThan(releaseIdx);
  });

  it('draft rejects unknown markTag, missing cover file, and non-image cover without touching the bridge', async () => {
    const { calls } = installFakeEnv();
    const h = getHandler('draft');

    const badTag = (await h(
      { video: sampleVideo, desc: 'x', markTag: '随便写写', task: 'wechat-channels', timeout: 30 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };
    expect(badTag.success).toBe(false);
    expect(badTag.message).toContain('不认识的视频标注');

    const missingCover = (await h(
      { video: sampleVideo, desc: 'x', cover: 'nope.jpg', task: 'wechat-channels', timeout: 30 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };
    expect(missingCover.success).toBe(false);
    expect(missingCover.message).toContain('找不到封面文件');

    const badImage = (await h(
      { video: sampleVideo, desc: 'x', cover: sampleTxt, task: 'wechat-channels', timeout: 30 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };
    expect(badImage.success).toBe(false);
    expect(badImage.message).toContain('封面只收');

    expect(calls).toHaveLength(0);
  });

  it('draft collection fails with the full existing collection list when the requested one is absent', async () => {
    installFakeEnv({ collectionNames: ['小学英语二年级', '小学英语三年级'], collectionRequested: '小学英语一年级', collectionSelected: '小学英语二年级' });
    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了', collection: '小学英语一年级', task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };

    expect(res.success).toBe(false);
    expect(res.message).toContain('合集列表里没有');
    expect(res.message).toContain('小学英语二年级');
  });

  it('draft fails when the cover dialog does not close after confirm', async () => {
    installFakeEnv({ coverDialogClosed: false });
    const res = (await getHandler('draft')(
      { video: sampleVideo, desc: '第1集 机器人逃跑了', cover: sampleCover, task: 'wechat-channels', timeout: 60 },
      { cwd: tmpDir },
    )) as { success: boolean; message?: string };

    expect(res.success).toBe(false);
    expect(res.message).toContain('弹窗没有关闭');
  });

  it('draft page expressions execute cleanly on a domino shadowRoot fixture', () => {
    const win = createWindow(
      '<html><body><div>小雅和泓泓</div><div>申请认证</div><div>视频号ID: sphuwgjkmznvDFO</div><wujie-app></wujie-app></body></html>',
      'https://channels.weixin.qq.com/platform/post/draftListManager',
    );
    const shadowDoc = createWindow(
      '<div><span>草稿箱 (2)</span><div class="post-draft-item">第1集 机器人逃跑了 编辑 删除</div><div class="post-draft-item">旧草稿 编辑 删除</div></div>',
    ).document;
    // ShadowRoot 继承自 DocumentFragment，具备 textContent；domino 的 Document 节点 textContent 按规范为 null，改用 body 模拟
    Object.defineProperty(win.document.querySelector('wujie-app'), 'shadowRoot', { value: shadowDoc.body });

    // 验证草稿箱解析逻辑能正确穿过 shadowRoot 并去掉末尾「编辑 删除」
    const res = vm.runInNewContext(
      `(() => { const h = document.querySelector('wujie-app'); const ROOT = h && h.shadowRoot ? h.shadowRoot : document; const text = (ROOT.textContent || '').replace(/\\s+/g, ' '); const items = [...ROOT.querySelectorAll('.post-draft-item')].map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim().replace(/\\s*编辑\\s*删除\\s*$/, '')); const m = text.match(/草稿箱\\s*\\(\\s*(\\d+)\\s*\\)/); return { items, count: m ? Number(m[1]) : null }; })()`,
      { document: win.document },
    ) as { items: string[]; count: number };

    expect(res.count).toBe(2);
    expect(res.items).toEqual(['第1集 机器人逃跑了', '旧草稿']);
  });
});
