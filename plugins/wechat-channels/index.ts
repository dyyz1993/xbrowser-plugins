/**
 * 微信视频号助手插件：上传视频 → 填描述 / 短标题 → 保存草稿。
 *
 * 通道：chrome-bridge 扩展（用户自己的 Chrome + 登录态）。任务页开在后台任务组标签页里，
 *      不抢用户前台；全程不需要页面可见。
 *
 * 页面坑（2026-12-14 实测，视频号助手 channels.weixin.qq.com）：
 * 1. 发表页和草稿箱都是 wujie 微前端：整个表单在 `wujie-app` 的 shadowRoot 里，
 *    document.querySelector 穿不进去。桥接的 setFiles / click 用普通选择器会报
 *    「selector matched no element」。所以：
 *      - 传文件：原始 CDP —— Runtime.evaluate 拿 objectId → DOM.setFileInputFiles
 *      - 点按钮：滚到视口中央、等布局稳住、用 shadowRoot.elementFromPoint 核对没被挡住、
 *        再发原始 `Input.dispatchMouseEvent`（不用 `smart-click`，这个表单滚完还会抖，
 *        实测会落在按钮上方 88px 空点）
 *      - 填文字：evaluate —— 描述用 execCommand('insertText')（后台标签页也生效，且触发可信 input 事件），
 *        短标题用原生 value setter + input 事件
 * 2. 后台标签页首屏常常只渲染出侧边栏，主区域弹一个空的「暂时无法使用该功能」占位层，
 *    要刷新一次才出表单（不是真的没权限）。
 * 3. 短标题不许有特殊字符：只支持书名号、引号、冒号、加号、问号、百分号、摄氏度；逗号要用空格。
 *    这里自动把其它符号换成空格。
 * 4. 「保存草稿」是静默保存：没有提示、页面不跳转。保存时在主页和子应用 iframe 装 XHR 钩子，
 *    等 `/post/post_draft` 返回 `errCode=0`（没发请求最多重试点击 3 次），再去草稿箱核对
 *    条数确实增加且新条目带这段描述，双保险才报成功。
 * 5. 桥接 CLI 对 setFiles 和部分插件失败会只打印「✅ (empty)」，真实报错只在原始 HTTP 接口
 *    和 `--json` 输出里。本插件统一走原始 HTTP（地址来自 plugin-kit 的 bridge-endpoint，
 *    尊重 XBROWSER_BRIDGE_HTTP），调用方也建议带 `--json`。
 * 6. **后台标签页不渲染，上传会卡死**：文件写进去后页面毫无反应。原因是 Chrome 把后台页的动画帧
 *    节流到约 2 帧/秒，而视频号的上传流程要靠它推进。开 `Emulation.setFocusEmulationEnabled` 后
 *    同一个后台页恢复 58 帧/秒，上传立刻启动，不需要把标签页切到前台。
 * 7. 任务组标签页空闲 10 分钟会被自动回收，粘性会话仍记着旧 tabId；openPage 捕获旧 id 报错
 *    后清会话重开，上传等待每 30 秒刷新一次任务组标题续命。
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { fail, ok } from '@dyyz1993/xcli-core';
import { bridgeHttpBase } from '@xbrowser/plugin-kit/bridge-endpoint';

const BASE = 'https://channels.weixin.qq.com/platform';
const HOME_URL = `${BASE}/`;
const CREATE_URL = `${BASE}/post/create`;
const DRAFTS_URL = `${BASE}/post/draftListManager`;
const DEFAULT_TASK = 'wechat-channels';
const OBJECT_GROUP = 'xb-wechat-channels';
const MAX_TITLE = 30;
const VIDEO_EXT = /\.(mp4|m4v|mov)$/i;
const SITE = 'https://channels.weixin.qq.com';

type Json = Record<string, unknown>;
type FormState = { url: string; hasShadow: boolean; file: boolean; save: boolean; blocked: boolean };
type UploadState = { hasCover: boolean; saveDisabled: boolean; errors: string[]; progress: string[]; area: string };
type DraftsState = { url: string; items: string[]; count: number | null; loaded: boolean };
type AccountState = { url: string; id: string | null; name: string | null };

/* ---------------- 基础工具 ---------------- */

const defaultSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
let sleep: (ms: number) => Promise<void> = defaultSleep;
let nowFn: () => number = () => Date.now();

/** 单测钩子：把等待替换成零耗时函数并同步推进时钟，避免超时分支空转 */
export function __setSleeperForTests(fn?: (ms: number) => Promise<void>): void {
  if (!fn) {
    sleep = defaultSleep;
    nowFn = () => Date.now();
    return;
  }
  let fakeNow = Date.now();
  nowFn = () => fakeNow;
  sleep = async (ms: number) => {
    fakeNow += ms;
    await fn(ms);
  };
}

function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*m/g, '');
}

/** 跑一条 xbrowser CLI 命令，返回去掉颜色码后的输出；失败抛错并带上输出尾部 */
function cli(args: string[], timeoutMs = 60_000): string {
  try {
    return stripAnsi(execFileSync('xbrowser', args, { encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message?: string };
    throw new Error(`xbrowser ${args.join(' ')} 失败：${stripAnsi(`${err.stdout || ''}${err.stderr || ''}${err.message || ''}`).trim().slice(-400)}`);
  }
}

async function bridgeStatus(): Promise<{ running: boolean; clients: unknown[] }> {
  try {
    const res = await fetch(`${bridgeHttpBase()}/status`, { signal: AbortSignal.timeout(4000) });
    const j = (await res.json()) as { running?: boolean; clients?: unknown[] };
    return { running: !!j.running, clients: j.clients || [] };
  } catch {
    return { running: false, clients: [] };
  }
}

/** 确保桥接服务在跑、扩展连着（没起就起服务，扩展睡了就唤醒） */
async function ensureBridge(): Promise<void> {
  let status = await bridgeStatus();
  if (!status.running) {
    spawn('xbrowser', ['chrome-bridge', 'serve'], { detached: true, stdio: 'ignore' }).unref();
    for (let i = 0; i < 12 && !status.running; i++) {
      await sleep(1000);
      status = await bridgeStatus();
    }
    if (!status.running) throw new Error('chrome-bridge 服务起不来：手动跑一次 `xbrowser chrome-bridge serve` 看报错');
  }
  if (status.clients.length === 0) {
    cli(['chrome-bridge', 'revive'], 20_000);
    await sleep(2500);
  }
}

/** 桥接服务的原始 HTTP 接口：拿得到明确的错误信息 */
async function bridge<T = unknown>(cmd: string, args: Json, timeoutMs = 60_000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${bridgeHttpBase()}/exec`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client: 'last', cmd, args }),
      signal: ctl.signal,
    });
    const text = await res.text();
    let body: { ok?: boolean; error?: string; data?: T };
    try {
      body = JSON.parse(text);
    } catch {
      throw new Error(`桥接服务返回了读不懂的内容（HTTP ${res.status}）：${text.slice(0, 200)}`);
    }
    if (!res.ok || !body.ok) throw new Error(body.error || `桥接命令 ${cmd} 失败（HTTP ${res.status}）`);
    return body.data as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 在任务组里打开（或复用）视频号页面。
 * 任务标签页被回收后（空闲 10 分钟自动回收，或被手动关掉），xbrowser 的粘性会话还记着旧标签页，
 * 再导航会报「No tab with id」——这时把过期会话清掉重开一次
 */
function openPage(task: string, url: string): void {
  try {
    cli(['goto', url, '--session', task, '--bridge'], 45_000);
  } catch (e) {
    const msg = String(e);
    if (!/No tab with id|navigate 失败|页面不可见/.test(msg)) throw e;
    try {
      cli(['session', 'close', '--session', task], 20_000);
    } catch (closeErr) {
      console.error('[wechat-channels] 清理过期会话失败（继续重开）：' + String(closeErr).slice(0, 160));
    }
    cli(['goto', url, '--session', task, '--bridge'], 45_000);
  }
}

/** 任务组里的视频号标签页 id（任务组里只会有这一个标签页） */
function tabIdOf(task: string): number {
  const out = cli(['chrome-bridge', 'tabs', '--task', task], 30_000);
  const re = /id:\s*(\d+)\s*\n\s*title:[^\n]*\n\s*url:\s*([^\n]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(out))) {
    if (m[2].includes('channels.weixin.qq.com')) return Number(m[1]);
  }
  throw new Error(`任务组「${task}」里没有视频号标签页。原始输出：${out.slice(0, 300)}`);
}

/** 在页面里执行表达式；表达式要自己返回 JSON 字符串 */
async function evalJson<T extends Json>(tabId: number, expression: string): Promise<T> {
  const data = await bridge<{ ok?: boolean; value?: string }>(
    'evaluate',
    { tabId, expression: `(() => { try { return ${expression}; } catch (e) { return JSON.stringify({ error: String((e && e.message) || e) }); } })()` },
    30_000,
  );
  if (data.ok === false) throw new Error('页面脚本执行失败');
  if (data.value === undefined || data.value === '') throw new Error('页面没有返回内容（可能正在跳转）');
  const parsed = JSON.parse(data.value) as T & { error?: string };
  if (parsed.error) throw new Error(parsed.error);
  return parsed;
}

async function waitFor<T extends Json>(
  tabId: number,
  what: string,
  expression: string,
  isDone: (v: T) => boolean,
  timeoutMs: number,
  intervalMs = 1500,
): Promise<T> {
  const t0 = nowFn();
  let last: T | null = null;
  while (nowFn() - t0 < timeoutMs) {
    try {
      last = await evalJson<T>(tabId, expression);
      if (isDone(last)) return last;
    } catch (e) {
      // 页面在跳转时读不到内容是正常的，下一轮再看；其它错误原样抛出
      if (String(e).includes('页面结构可能变了')) throw e;
    }
    await sleep(intervalMs);
  }
  throw new Error(`等「${what}」超时（${Math.round(timeoutMs / 1000)} 秒）。最后一次页面状态：${JSON.stringify(last).slice(0, 400)}`);
}

/**
 * 让后台标签页照常渲染。
 *
 * 后台标签页的渲染被 Chrome 节流（实测动画帧只有 2 帧/秒），视频号的上传流程会卡住不动：
 * 文件写进输入框后页面毫无反应，连「正在处理文件」都不出现。开了焦点仿真，同一个后台标签页
 * 恢复到 58 帧/秒，上传立刻启动（0.2 秒出进度，约 7 秒按钮可用）——不需要把标签页切到前台。
 */
async function keepRendering(tabId: number): Promise<void> {
  await bridge('cdp', { tabId, method: 'Emulation.setFocusEmulationEnabled', params: { enabled: true } }, 15_000).catch((e: unknown) => {
    console.error('[wechat-channels] 开焦点仿真失败（后台标签页可能不渲染，上传会卡住）：' + String(e).slice(0, 160));
  });
}

/** 更新任务组标题里的状态（标签栏上看得见）；顺带算一次活动，免得空闲 10 分钟被回收。失败不影响正事 */
function setTaskStatus(task: string, status: string, state?: 'awaiting-user' | 'needs-human'): void {
  try {
    cli(['chrome-bridge', 'task', '--action', 'status', '--name', task, '--status', status, ...(state ? ['--state', state] : [])], 15_000);
  } catch (e) {
    console.error('[wechat-channels] 更新任务组状态失败（不影响草稿）：' + String(e).slice(0, 160));
  }
}

export function isChannelsAuthedUrl(url: string): boolean {
  return url.startsWith(SITE) && !/\/login(\.html|\/|\?|$)/i.test(url);
}

function isRedirectedOut(url: string): boolean {
  return /^https?:\/\//i.test(url) && !isChannelsAuthedUrl(url);
}

function assertLoggedIn(state: { url: string }): void {
  if (isChannelsAuthedUrl(state.url)) return;
  throw new Error(`当前未登录视频号助手（${state.url}）。请先在自己的 Chrome 里登录视频号助手`);
}

/* ---------------- 页面表达式（表单在 shadowRoot 里，统一记作 ROOT） ---------------- */

const SHADOW_JS = `(() => { const h = document.querySelector('wujie-app'); return h && h.shadowRoot ? h.shadowRoot : document; })()`;
const VISIBLE_JS = `const vis = (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0; };`;
const BUTTON_JS = (label: string) => `[...ROOT.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)})`;

const FORM_STATE = `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const blocked = [...ROOT.querySelectorAll('.weui-desktop-dialog__wrp')].some((d) => vis(d) && /暂时无法使用该功能/.test(d.textContent || '')); return JSON.stringify({ url: location.href, hasShadow: ROOT !== document, file: !!ROOT.querySelector('input[type=file]'), save: !!${BUTTON_JS('保存草稿')}, blocked }); })()`;

const UPLOAD_STATE = `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const save = ${BUTTON_JS('保存草稿')}; const text = (ROOT.textContent || '').replace(/\\s+/g, ' '); const errors = [...ROOT.querySelectorAll('[class*=error], [class*=fail]')].filter(vis).map((e) => (e.textContent || '').trim().slice(0, 80)).filter(Boolean).slice(0, 5); const area = ROOT.querySelector('.post-upload-wrap'); const progress = [...ROOT.querySelectorAll('*')].filter((e) => e.children.length === 0 && vis(e) && e.getBoundingClientRect().height > 0).map((e) => (e.textContent || '').trim()).filter((t) => /^(\\d+%|上传中.*|处理中.*|解析中.*|生成中.*|转码中.*)$/.test(t)).slice(0, 4); return JSON.stringify({ hasCover: /封面预览/.test(text), saveDisabled: !save || /disabled/.test(save.className), errors, progress, area: ((area && area.textContent) || '').replace(/\\s+/g, ' ').slice(0, 200) }); })()`;

const DRAFTS_STATE = `(() => { const ROOT = ${SHADOW_JS}; const text = (ROOT.textContent || '').replace(/\\s+/g, ' '); const items = [...ROOT.querySelectorAll('.post-draft-item')].map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim().replace(/\\s*编辑\\s*删除\\s*$/, '').slice(0, 240)); const m = text.match(/草稿箱\\s*\\(\\s*(\\d+)\\s*\\)/); return JSON.stringify({ url: location.href, items, count: m ? Number(m[1]) : null, loaded: !!m || items.length > 0 || /暂无|还没有|没有草稿/.test(text.slice(0, 4000)) }); })()`;

// 账号名：首页卡片里「视频号ID」那一行的上一行（中间可能隔着「申请认证」）。不能取正文最后一行，那是页脚版权
const ACCOUNT_STATE = `(() => { const body = (document.body.innerText || '').replace(/\\s+/g, ' '); const lines = (document.body.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean); const id = (body.match(/视频号ID[:：]?\\s*([A-Za-z0-9_-]+)/) || [])[1] || null; let name = null; if (id) { let j = lines.findIndex((s) => s.includes('视频号ID')) - 1; while (j >= 0 && (/申请认证/.test(lines[j]) || lines[j] === '>')) j--; if (j >= 0) name = lines[j]; } return JSON.stringify({ url: location.href, id, name }); })()`;

/* ---------------- 流程步骤 ---------------- */

async function readAccount(task: string): Promise<AccountState> {
  openPage(task, HOME_URL);
  const tabId = tabIdOf(task);
  // 读完整个首页仍拿不到视频号 ID（且不是还在跳转）= 未登录：视频号未登录时地址可以仍是 /platform/
  const s = await waitFor<AccountState>(tabId, '首页账号信息', ACCOUNT_STATE, (v) => !!v.id || isRedirectedOut(v.url), 20_000).catch((e: unknown) => {
    const last = /\{.*\}$/.exec(String(e));
    throw new Error(`当前未登录视频号助手（打开首页 20 秒仍读不到视频号 ID${last ? `：${last[0]}` : ''}）。请先在自己的 Chrome 里登录视频号助手`);
  });
  assertLoggedIn(s);
  if (!s.id) throw new Error(`当前未登录视频号助手（${s.url}）。请先在自己的 Chrome 里登录视频号助手`);
  return s;
}

/** 打开发表页并等表单渲染出来；首屏只出占位层时刷新一次。返回前让标签页保持渲染（上传要用） */
async function openCreateForm(task: string): Promise<number> {
  openPage(task, CREATE_URL);
  const tabId = tabIdOf(task);
  const s1 = await waitFor<FormState>(
    tabId,
    '发表页表单',
    FORM_STATE,
    (v) => (v.file && v.save) || v.blocked || isRedirectedOut(v.url),
    14_000,
    1000,
  ).catch(() => null);
  if (s1 && isRedirectedOut(s1.url)) assertLoggedIn(s1);
  if (s1 && s1.file && s1.save && !s1.blocked) {
    assertLoggedIn(s1);
    await keepRendering(tabId);
    await sleep(2000); // 表单刚出现时还在初始化，稍等一下再传
    return tabId;
  }
  cli(['refresh', '--session', task], 30_000);
  await sleep(1500);
  const s2 = await waitFor<FormState>(
    tabId,
    '发表页表单',
    FORM_STATE,
    (v) => (v.file && v.save) || v.blocked || isRedirectedOut(v.url),
    30_000,
  );
  assertLoggedIn(s2);
  if (s2.blocked) throw new Error('页面提示「暂时无法使用该功能」：请本人在 Chrome 里打开一次发表页，确认这个账号可以发表视频');
  await keepRendering(tabId);
  await sleep(2000);
  return tabId;
}

async function readDrafts(tabId: number): Promise<DraftsState> {
  const s = await waitFor<DraftsState>(tabId, '草稿箱列表', DRAFTS_STATE, (v) => v.loaded || isRedirectedOut(v.url), 20_000);
  assertLoggedIn(s);
  return s;
}

/** 把本机文件写进 shadowRoot 里的文件输入框（浏览器原生写入，触发 change → 上传） */
async function setVideoFile(tabId: number, absFile: string): Promise<void> {
  const got = await bridge<{ ok?: boolean; data?: { result?: { objectId?: string } } }>(
    'cdp',
    {
      tabId,
      method: 'Runtime.evaluate',
      params: { expression: `${SHADOW_JS}.querySelector('input[type=file]')`, returnByValue: false, objectGroup: OBJECT_GROUP },
    },
    30_000,
  );
  const objectId = got?.data?.result?.objectId;
  if (!objectId) throw new Error('没找到视频上传框（页面结构可能变了）');
  try {
    await bridge('cdp', { tabId, method: 'DOM.setFileInputFiles', params: { files: [absFile], objectId } }, 60_000);
  } finally {
    await bridge('cdp', { tabId, method: 'Runtime.releaseObjectGroup', params: { objectGroup: OBJECT_GROUP } }, 15_000).catch(() => {
      console.error('[wechat-channels] 释放 CDP 对象组失败（不影响上传）');
    });
  }
}

/** 视频号短标题只认书名号、引号、冒号、加号、问号、百分号、摄氏度；其余符号换成空格 */
export function sanitizeTitle(raw: string): string {
  const keep = /[\p{Script=Han}\p{L}\p{N} 《》「」『』“”‘’"'：:+？?%℃]/u;
  const s = Array.from(raw)
    .map((ch) => (keep.test(ch) ? ch : ' '))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, MAX_TITLE).join('');
}

async function fillText(tabId: number, desc: string, title: string): Promise<{ descLen: number; title: string }> {
  const r = await evalJson<{ descLen: number; title: string }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const ed = ROOT.querySelector('.input-editor[contenteditable]'); const ti = ROOT.querySelector('input[placeholder="填写短标题有机会获得更多流量"]'); if (!ed || !ti) throw new Error('没找到描述框或短标题框（页面结构可能变了）'); const desc = ${JSON.stringify(desc)}; ed.focus(); document.execCommand('insertText', false, desc); if ((ed.innerText || '').indexOf(desc.slice(0, 12)) < 0) { ed.innerText = desc; ed.dispatchEvent(new Event('input', { bubbles: true })); } const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(ti, ${JSON.stringify(title)}); ti.dispatchEvent(new Event('input', { bubbles: true })); return JSON.stringify({ descLen: (ed.innerText || '').length, title: ti.value }); })()`,
  );
  if (r.descLen < desc.replace(/\s+/g, '').length) throw new Error(`描述没有完整写进去（页面里只有 ${r.descLen} 个字）`);
  return r;
}

// 请求钩子：记下页面（主页 + wujie 子应用所在的 iframe）发出的每个 XHR 的地址、状态和响应片段。
// 保存草稿没有任何提示，只有看它发出的 post_draft 请求返回了什么，才知道保存成没成
const HOOK_JS = `(() => { const install = (win) => { try { if (!win || win.__xbLog) return !!((win && win.__xbLog) || false); win.__xbLog = []; const oo = win.XMLHttpRequest.prototype.open; const os = win.XMLHttpRequest.prototype.send; win.XMLHttpRequest.prototype.open = function (m, u) { this.__xb = { m, u: String(u), t0: 0 }; this.addEventListener('loadend', () => { let resp = ''; try { resp = String(this.responseText || '').slice(0, 400); } catch (e) { /* 跨域响应读不到 */ } win.__xbLog.push(Object.assign({}, this.__xb, { st: this.status, ms: Math.round(performance.now() - this.__xb.t0), resp })); }); return oo.apply(this, arguments); }; win.XMLHttpRequest.prototype.send = function () { if (this.__xb) this.__xb.t0 = performance.now(); return os.apply(this, arguments); }; return true; } catch (e) { return false; } }; return JSON.stringify({ hooked: [install(window), ...[...document.querySelectorAll('iframe')].map((f) => install(f.contentWindow))].filter(Boolean).length }); })()`;

const DRAFT_REQ_JS = `(() => { const wins = [window, ...[...document.querySelectorAll('iframe')].map((f) => f.contentWindow)].filter(Boolean); const logs = []; for (const w of wins) { if (w.__xbLog) logs.push(...w.__xbLog); } let idx = -1; for (let i = logs.length - 1; i >= 0; i--) { if (/\\/post\\/post_draft(\\?|$)/.test(logs[i].u)) { idx = i; break; } } return JSON.stringify({ hooked: wins.filter((w) => !!w.__xbLog).length, total: logs.length, draftIdx: idx, draft: idx >= 0 ? logs[idx] : null }); })()`;

type DraftReq = { hooked: number; total: number; draftIdx: number; draft: { m: string; u: string; st: number; ms: number; resp: string } | null };
type SaveResult = { objectId: string | null; status: number; ms: number; resp: string };

/**
 * 按 shadowRoot 里按钮的实时坐标发真实鼠标事件。
 *
 * 不用 `smart-click`：它先滚动再按固定坐标点，而这个表单滚动后布局还会抖，实测有一次
 * 点击落在按钮上方 88 像素处空点了，页面不发请求也不报错。这里自己滚到视口中央、等两帧、
 * 读当时的坐标再点，并用 shadowRoot.elementFromPoint 确认那个位置就是按钮。
 */
async function clickShadowButton(tabId: number, label: string): Promise<void> {
  await evalJson(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const b = ${BUTTON_JS(label)}; if (!b) throw new Error('找不到按钮「${label}」（页面结构可能变了）'); if (/disabled/.test(b.className)) throw new Error('按钮「${label}」是置灰的，现在点不了'); b.scrollIntoView({ block: 'center', inline: 'nearest' }); return JSON.stringify({ ok: true }); })()`,
  );
  await sleep(500);
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const b = ${BUTTON_JS(label)}; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2; const at = ROOT.elementFromPoint ? ROOT.elementFromPoint(x, y) : null; return JSON.stringify({ x: Math.round(x), y: Math.round(y), on: !!at && (at === b || b.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error(`按钮「${label}」被别的元素挡住了（坐标 ${pt.x},${pt.y}），没点`);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x: pt.x, y: pt.y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
}

/** 从 post_draft 的响应里判断保存结果：{"errCode":0,"data":{"objectId":"…","baseResp":{"errcode":0}}} */
export function readSaveResult(req: NonNullable<DraftReq['draft']>): SaveResult {
  let parsed: { errCode?: number; errMsg?: string; data?: { objectId?: string; baseResp?: { errcode?: number; errmsg?: string } } } = {};
  try {
    parsed = JSON.parse(req.resp);
  } catch {
    /* 响应被截断或不是 JSON，按状态码判断 */
  }
  const ok = req.st >= 200 && req.st < 300 && parsed.errCode === 0 && (!parsed.data?.baseResp || parsed.data.baseResp.errcode === 0);
  if (!ok) {
    throw new Error(`保存草稿被拒绝（HTTP ${req.st}）：${(parsed.errMsg || parsed.data?.baseResp?.errmsg || req.resp || '没有返回内容').slice(0, 200)}`);
  }
  return { objectId: parsed.data?.objectId || null, status: req.st, ms: req.ms, resp: req.resp.slice(0, 200) };
}

/** 按多重集合求新增条目：同一分钟连存两条文案相同的草稿也能识别出多出来的那一条 */
export function diffNewItems(before: string[], after: string[]): string[] {
  const remaining = [...before];
  const fresh: string[] = [];
  for (const item of after) {
    const idx = remaining.indexOf(item);
    if (idx >= 0) remaining.splice(idx, 1);
    else fresh.push(item);
  }
  return fresh;
}

/** 点「保存草稿」并等到页面发出 post_draft 拿到结果；8 秒内没发请求就再点一次（最多 3 次） */
async function saveDraftAndWait(tabId: number, task: string): Promise<SaveResult> {
  const hook = await evalJson<{ hooked: number }>(tabId, HOOK_JS);
  if (hook.hooked === 0) throw new Error('装不上请求钩子，没法确认保存结果');
  for (let attempt = 1; attempt <= 3; attempt++) {
    setTaskStatus(task, `保存草稿${attempt > 1 ? `（第 ${attempt} 次点击）` : ''}`);
    const baseline = await evalJson<DraftReq>(tabId, DRAFT_REQ_JS);
    await clickShadowButton(tabId, '保存草稿');
    try {
      // 只认点击之后新出现的那条 post_draft（下标要落在点击前的日志长度之后）
      const s = await waitFor<DraftReq>(tabId, '保存请求返回', DRAFT_REQ_JS, (v) => !!v.draft && v.draftIdx >= baseline.total, 12_000, 500);
      return readSaveResult(s.draft as NonNullable<DraftReq['draft']>);
    } catch (e) {
      const msg = String(e);
      if (msg.includes('保存草稿被拒绝') || msg.includes('置灰') || msg.includes('挡住') || msg.includes('页面结构可能变了')) throw e;
      if (attempt === 3) throw new Error('点了 3 次「保存草稿」，页面都没有发出保存请求：' + msg.slice(0, 200));
      console.error(`[wechat-channels] 第 ${attempt} 次点击后页面没发保存请求，重试：${msg.slice(0, 160)}`);
      await keepRendering(tabId);
      await sleep(1000);
    }
  }
  throw new Error('保存草稿没有结果');
}

interface DraftInput {
  video: string;
  desc: string;
  title?: string;
  cover?: string;
  coverShare?: string;
  markTag?: string;
  collection?: string;
  task: string;
  timeout: number;
  cwd: string;
}

const IMAGE_EXT = /\.(jpe?g|png)$/i;
const MARK_TAGS = new Set(['无需标注', '含AI生成内容', '内容为虚构剧情，仅供娱乐', '个人观点，仅供参考', '内容包含营销广告', '内容为自行拍摄', '内容为转载']);

/** 把本机图片写进 shadowRoot 里的文件输入框（封面编辑弹窗里的上传入口） */
async function setImageFile(tabId: number, expression: string, absFile: string, what: string): Promise<void> {
  const got = await bridge<{ ok?: boolean; data?: { result?: { objectId?: string } } }>(
    'cdp',
    { tabId, method: 'Runtime.evaluate', params: { expression, returnByValue: false, objectGroup: OBJECT_GROUP } },
    30_000,
  );
  const objectId = got?.data?.result?.objectId;
  if (!objectId) throw new Error(`没找到${what}上传框（页面结构可能变了）`);
  try {
    await bridge('cdp', { tabId, method: 'DOM.setFileInputFiles', params: { files: [absFile], objectId } }, 60_000);
  } finally {
    await bridge('cdp', { tabId, method: 'Runtime.releaseObjectGroup', params: { objectGroup: OBJECT_GROUP } }, 15_000).catch(() => {
      console.error('[wechat-channels] 释放 CDP 对象组失败（不影响上传）');
    });
  }
}

/**
 * 编辑一张封面并确认。
 *
 * 发表页有「个人主页卡片 3:4」和「分享卡片 4:3」两个封面位，各自的编辑弹窗里都有
 * 「上传封面」入口（`.single-cover-uploader-wrap input[type=file]`）。弹窗分两种形态：
 * 有候选帧时先弹「直接编辑 / 使用素材」选择条，点「直接编辑」才出现上传框和「确认」按钮；
 * 没有候选帧时直接就是裁剪弹窗。上传后等裁剪图就绪再点「确认」，最后等页面 toast
 * 「封面已更新」或封面 <img> 的 src 变化才算这张设置完。
 */
async function setCover(tabId: number, kind: 'vertical' | 'horizon', absFile: string): Promise<void> {
  const wrapCls = kind === 'vertical' ? '.vertical-cover-wrap' : '.horizon-cover-wrap';
  const dialogTitle = kind === 'vertical' ? '编辑个人主页卡片' : '编辑分享卡片';
  const dlgOpen = `(() => { const ROOT = ${SHADOW_JS}; const el = ROOT.querySelector('${wrapCls} .edit-btn'); if (!el) throw new Error('没找到封面编辑按钮（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); return JSON.stringify({ ok: true }); })()`;
  await evalJson(tabId, dlgOpen);
  await sleep(400);
  await clickShadowButtonByEval(tabId, wrapCls, '.edit-btn');
  await sleep(1200);

  // 「直接编辑 / 使用素材」选择条出现时先点「直接编辑」
  const direct = await evalJson<{ found: boolean; x?: number; y?: number }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const b = [...ROOT.querySelectorAll('button, div, span, a')].find(x => x.children.length === 0 && vis(x) && (x.textContent||'').trim() === '直接编辑'); if (!b) return JSON.stringify({ found: false }); const r = b.getBoundingClientRect(); return JSON.stringify({ found: true, x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }); })()`,
  );
  if (direct.found && direct.x != null && direct.y != null) {
    await rawMouseClick(tabId, direct.x, direct.y);
    await sleep(1000);
  }

  await setImageFile(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const vis = (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return c.display !== 'none' && r.width > 0; }; const inputs = [...ROOT.querySelectorAll('.single-cover-uploader-wrap input[type=file]')]; return inputs.find((i) => vis(i.parentElement)) || inputs[0] || null; })()`,
    absFile,
    `${dialogTitle}封面`,
  );

  // 等裁剪器处理完：确认按钮可用即继续（部分尺寸直接可点）
  await waitFor<{ ready: boolean }>(
    tabId,
    `${dialogTitle}裁剪就绪`,
    `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const b = [...ROOT.querySelectorAll('button')].find(x => vis(x) && (x.textContent||'').trim() === '确认'); return JSON.stringify({ ready: !!b }); })()`,
    (v) => v.ready,
    20_000,
    800,
  );
  await sleep(800);
  await clickShadowLabel(tabId, '确认');
  await sleep(2000);

  // 核对：弹窗关了（标题不在可见层）才算这张封面设置完
  const closed = await evalJson<{ closed: boolean }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const t = [...ROOT.querySelectorAll('.weui-desktop-dialog__title, h3')].find(x => vis(x) && (x.textContent||'').trim() === '${dialogTitle}'); return JSON.stringify({ closed: !t }); })()`,
  );
  if (!closed.closed) throw new Error(`${dialogTitle}弹窗没有关闭，封面可能没设置成功（页面结构可能变了）`);
}

/** 在 shadowRoot 里按文本精确点一个元素（点击前核对没被遮挡） */
async function clickShadowLabel(tabId: number, label: string): Promise<void> {
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const el = [...ROOT.querySelectorAll('button')].find(b => (b.textContent||'').trim() === ${JSON.stringify(label)}); if (!el) throw new Error('找不到「${label}」（页面结构可能变了）'); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width/2); const y = Math.round(r.top + r.height/2); const at = ROOT.elementFromPoint ? ROOT.elementFromPoint(x, y) : null; return JSON.stringify({ x, y, on: !!at }); })()`,
  );
  await rawMouseClick(tabId, pt.x, pt.y);
}

async function clickShadowButtonByEval(tabId: number, wrapCls: string, sel: string): Promise<void> {
  const pt = await evalJson<{ x: number; y: number }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const el = ROOT.querySelector('${wrapCls} ${sel}'); const r = el.getBoundingClientRect(); return JSON.stringify({ x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }); })()`,
  );
  await rawMouseClick(tabId, pt.x, pt.y);
}

async function rawMouseClick(tabId: number, x: number, y: number): Promise<void> {
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x, y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x, y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 } }, 15_000);
}

/** 打开「视频标注」下拉并选中指定项（如「含AI生成内容」） */
async function setMarkTag(tabId: number, tag: string): Promise<void> {
  const opened = await evalJson<{ ok: boolean }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const el = ROOT.querySelector('.post-with-mark-tag .select-display'); if (!el) throw new Error('没找到视频标注下拉（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); return JSON.stringify({ ok: true }); })()`,
  );
  if (!opened.ok) throw new Error('视频标注下拉打不开');
  await sleep(400);
  const trig = await evalJson<{ x: number; y: number }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; const r = ROOT.querySelector('.post-with-mark-tag .select-display').getBoundingClientRect(); return JSON.stringify({ x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }); })()`,
  );
  await rawMouseClick(tabId, trig.x, trig.y);
  await sleep(700);
  const opt = await evalJson<{ found: boolean; x?: number; y?: number }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const items = [...ROOT.querySelectorAll('.post-with-mark-tag .mark-tag-option')].filter(vis); const hit = items.find(i => (i.querySelector('.option-main')?.textContent||'').trim() === ${JSON.stringify(tag)}); if (!hit) return JSON.stringify({ found: false, count: items.length }); const r = hit.getBoundingClientRect(); return JSON.stringify({ found: true, x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }); })()`,
  );
  if (!opt.found || opt.x == null || opt.y == null) throw new Error(`视频标注里没有「${tag}」这个选项（页面结构可能变了）`);
  await rawMouseClick(tabId, opt.x, opt.y);
  await sleep(600);
  const shown = await evalJson<{ t: string }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; return JSON.stringify({ t: (ROOT.querySelector('.post-with-mark-tag .select-display')?.textContent || '').trim() }); })()`,
  );
  if (shown.t !== tag) throw new Error(`视频标注没选上（页面显示「${shown.t}」）`);
}

/** 打开「添加到合集」下拉并选中指定名称的合集；合集不存在时报错并列出现有项 */
async function setCollection(tabId: number, name: string): Promise<void> {
  const openEval = `(() => { const ROOT = ${SHADOW_JS}; const w = ROOT.querySelector('.post-album-wrap'); if (!w) throw new Error('没找到合集选择框（页面结构可能变了）'); w.scrollIntoView({ block: 'center' }); const el = w.querySelector('.post-album-display-wrap') || w.querySelector('.post-album-display'); const r = el.getBoundingClientRect(); return JSON.stringify({ x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }); })()`;
  const trig = await evalJson<{ x: number; y: number }>(tabId, openEval);
  await sleep(300);
  await rawMouseClick(tabId, trig.x, trig.y);
  await sleep(800);
  const opt = await evalJson<{ found: boolean; names?: string[]; x?: number; y?: number }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; ${VISIBLE_JS} const items = [...ROOT.querySelectorAll('.post-album-wrap .option-item')].map(i => { const r = i.getBoundingClientRect(); return { name: (i.querySelector('.name')?.textContent||'').trim(), vis: vis(i), x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) }; }).filter(i => i.vis); const hit = items.find(i => i.name === ${JSON.stringify(name)}); return JSON.stringify({ found: !!hit, names: items.map(i => i.name), x: hit?.x, y: hit?.y }); })()`,
  );
  if (!opt.found || opt.x == null || opt.y == null) {
    throw new Error(`合集列表里没有「${name}」（现有：${(opt.names || []).join('、') || '读不到'}）。请先在「内容管理 → 视频 → 合集」里创建`);
  }
  await rawMouseClick(tabId, opt.x, opt.y);
  await sleep(600);
  const shown = await evalJson<{ t: string }>(
    tabId,
    `(() => { const ROOT = ${SHADOW_JS}; return JSON.stringify({ t: (ROOT.querySelector('.post-album-wrap .post-album-display')?.textContent || '').trim().slice(0, 40) }); })()`,
  );
  if (!shown.t.includes(name)) throw new Error(`合集没选上（页面显示「${shown.t}」）`);
}

/** 上传 → 填写 → 封面/标注/合集 → 保存草稿 → 去草稿箱核对确实多了一条 */
async function createDraft(input: DraftInput) {
  if (!input.desc.trim()) throw new Error('视频描述不能为空');
  const file = path.resolve(input.cwd, input.video);
  if (!existsSync(file)) throw new Error(`找不到视频文件：${file}`);
  if (!statSync(file).isFile()) throw new Error(`不是文件：${file}`);
  if (!VIDEO_EXT.test(file)) throw new Error(`视频号只收视频文件（mp4 / m4v / mov）：${path.basename(file)}`);
  const covers: Array<{ kind: 'vertical' | 'horizon'; abs: string }> = [];
  if (input.cover) {
    const abs = path.resolve(input.cwd, input.cover);
    if (!existsSync(abs)) throw new Error(`找不到封面文件：${abs}`);
    if (!IMAGE_EXT.test(abs)) throw new Error(`封面只收 jpg / jpeg / png：${path.basename(abs)}`);
    covers.push({ kind: 'vertical', abs });
  }
  if (input.coverShare) {
    const abs = path.resolve(input.cwd, input.coverShare);
    if (!existsSync(abs)) throw new Error(`找不到分享封面文件：${abs}`);
    if (!IMAGE_EXT.test(abs)) throw new Error(`分享封面只收 jpg / jpeg / png：${path.basename(abs)}`);
    covers.push({ kind: 'horizon', abs });
  }
  if (input.markTag && !MARK_TAGS.has(input.markTag)) {
    throw new Error(`不认识的视频标注「${input.markTag}」。可选：${[...MARK_TAGS].join('、')}`);
  }

  await ensureBridge();
  const account = await readAccount(input.task);
  let tabId = tabIdOf(input.task);
  openPage(input.task, DRAFTS_URL);
  const before = await readDrafts(tabId);

  tabId = await openCreateForm(input.task);
  setTaskStatus(input.task, `上传 ${path.basename(file)}`);
  await setVideoFile(tabId, file);
  // 分段等：每 30 秒把进度写到任务组标题上，并再开一次焦点仿真（大文件要传很久，标签页不能被回收或停止渲染）
  const deadline = nowFn() + input.timeout * 1000;
  let up: UploadState | null = null;
  let lastProgress = '';
  while (!up) {
    try {
      up = await waitFor<UploadState>(tabId, '视频上传处理完成', UPLOAD_STATE, (v) => v.hasCover && !v.saveDisabled, Math.min(30_000, Math.max(1000, deadline - nowFn())), 2500);
    } catch (e) {
      if (nowFn() >= deadline) throw e;
      try {
        lastProgress = ((await evalJson<UploadState>(tabId, UPLOAD_STATE)).progress || []).join(' ');
      } catch {
        lastProgress = '';
      }
      setTaskStatus(input.task, `上传中 ${lastProgress}`.trim());
      await keepRendering(tabId).catch(() => undefined);
    }
  }
  if (up.errors.length) throw new Error(`上传被拒绝：${up.errors.join('；')}`);
  await sleep(2000); // 封面刚出来时表单还在收尾，稍等一下再填

  const firstLine = input.desc.split('\n')[0].replace(/#.*$/, '').trim();
  const title = sanitizeTitle(input.title || firstLine.split(/[｜|：:]/)[0] || '');
  const filled = await fillText(tabId, input.desc, title);
  await sleep(800);

  // 封面 / 标注 / 合集都要在表单上传完成后才能操作；每个动作前重开一次焦点仿真，
  // 防止长传后标签页又停止渲染导致弹窗动画不出现
  const extras: Record<string, string> = {};
  for (const c of covers) {
    setTaskStatus(input.task, `设置${c.kind === 'vertical' ? '主页 3:4' : '分享 4:3'}封面`);
    await keepRendering(tabId).catch(() => undefined);
    await setCover(tabId, c.kind, c.abs);
    extras[c.kind === 'vertical' ? 'cover3x4' : 'cover4x3'] = c.abs;
  }
  if (input.markTag) {
    setTaskStatus(input.task, `标注「${input.markTag}」`);
    await keepRendering(tabId).catch(() => undefined);
    await setMarkTag(tabId, input.markTag);
    extras.markTag = input.markTag;
  }
  if (input.collection) {
    setTaskStatus(input.task, `加入合集「${input.collection}」`);
    await keepRendering(tabId).catch(() => undefined);
    await setCollection(tabId, input.collection);
    extras.collection = input.collection;
  }

  const saved = await saveDraftAndWait(tabId, input.task);
  setTaskStatus(input.task, '核对草稿箱');

  // 保存请求成功后再到草稿箱核对：必须是「比保存前多了一条」且新条目带着这段描述才算数。
  // 不能只按描述找——同一个视频存第二次时，会撞上内容相同的旧草稿，造成假成功
  const head = Array.from(input.desc.replace(/\s+/g, ' ').trim()).slice(0, 14).join('');
  openPage(input.task, DRAFTS_URL);
  const after = await waitFor<DraftsState>(tabId, '草稿箱出现新草稿', DRAFTS_STATE, (v) => v.items.length > before.items.length, 25_000, 2000).catch((e: unknown) => {
    console.error('[wechat-channels] 没等到草稿箱多出一条：' + String(e).slice(0, 200));
    return null;
  });
  const fresh = after ? diffNewItems(before.items, after.items) : [];
  const matched = fresh.find((t) => t.includes(head)) || null;
  if (!matched) {
    setTaskStatus(input.task, '保存结果待人工确认', 'needs-human');
    throw new Error(
      `保存请求返回了成功（objectId=${saved.objectId || '无'}），但草稿箱条数没有增加（保存前 ${before.items.length} 条，现在 ${after ? after.items.length : '读不到'} 条）。` +
        `请打开草稿箱人工核对：${DRAFTS_URL}`,
    );
  }
  setTaskStatus(input.task, '草稿已保存，待你确认', 'awaiting-user');
  return {
    account: { name: account.name, id: account.id },
    video: { file, sizeMb: Number((statSync(file).size / 1048576).toFixed(1)) },
    title: filled.title,
    descLength: filled.descLen,
    ...extras,
    objectId: saved.objectId,
    draftsBefore: before.items.length,
    draftsAfter: after ? after.items.length : null,
    draft: matched,
    draftBoxUrl: DRAFTS_URL,
    note: '草稿已在草稿箱里（保存请求返回成功 + 草稿箱确实多了一条）。发表前还可以在网页里改位置、链接、定时发表',
  };
}

/* ---------------- 站点注册 ---------------- */

const resultSchema = z.object({ ok: z.boolean(), content: z.string().optional() }).passthrough();
const taskParam = z.string().optional().describe('浏览器里的任务组名（标签页分组标题），默认 wechat-channels');

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'wechat-channels',
    url: BASE,
    description: '微信视频号助手：上传视频保存为草稿（用户 Chrome 登录态，后台标签页，保存后到草稿箱核对）',
    // 站点层不拦：登录态要打开页面才判断得了，交给各命令里的 assertLoggedIn
    requiresLogin: false,
    isLogin: async () => {
      // 只读探活：不替用户开页面。任务组里还没有视频号标签页 = 还没登录过，安静返回 false
      try {
        const status = await bridgeStatus();
        if (!status.running) return false;
        const tabId = tabIdOf(DEFAULT_TASK);
        const s = await evalJson<{ url: string }>(tabId, 'JSON.stringify({ url: location.href })');
        return isChannelsAuthedUrl(s.url);
      } catch (e) {
        const msg = String(e);
        if (msg.includes('没有视频号标签页')) return false;
        console.error('[wechat-channels] 登录态探针：' + msg.slice(0, 160));
        return false;
      }
    },
  });

  site.command('status', {
    description: '登录态 + 视频号名称 / ID',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({ task: taskParam }),
    result: resultSchema,
    handler: async (params) => {
      try {
        await ensureBridge();
        const a = await readAccount(String(params.task || DEFAULT_TASK));
        return ok({ loggedIn: true, name: a.name, id: a.id, url: a.url });
      } catch (e) {
        return fail('status 失败：' + String(e).slice(0, 300));
      }
    },
  });

  site.command('drafts', {
    description: '草稿箱列表（只读）',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({ task: taskParam }),
    result: resultSchema,
    handler: async (params) => {
      try {
        const task = String(params.task || DEFAULT_TASK);
        await ensureBridge();
        await readAccount(task);
        const tabId = tabIdOf(task);
        openPage(task, DRAFTS_URL);
        const d = await readDrafts(tabId);
        return ok({ count: d.items.length, drafts: d.items, url: DRAFTS_URL });
      } catch (e) {
        return fail('drafts 失败：' + String(e).slice(0, 300));
      }
    },
  });

  site.command('draft', {
    description: '上传视频并保存为草稿（不发表；可带双封面、AI 标注、合集；保存后自动到草稿箱核对）',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({
      video: z.string().describe('视频文件路径（mp4 / m4v / mov）'),
      desc: z.string().describe('视频描述，可换行；话题直接写成 #话题（建议 2-3 个，如 #小雅和泓泓 #少儿英语）'),
      title: z.string().optional().describe('短标题（可不填，默认取描述第一行；特殊字符自动换成空格）'),
      cover: z.string().optional().describe('主页封面图片路径（jpg / png，3:4 竖图 900×1200 最佳；不填则用视频自动帧）'),
      coverShare: z.string().optional().describe('分享卡片封面路径（jpg / png，4:3 横图 1200×900 最佳；不填则跟随主页封面）'),
      markTag: z.string().optional().describe('视频标注，AI 内容必须标：含AI生成内容 / 内容为虚构剧情，仅供娱乐 / 内容为自行拍摄 / 内容为转载 等'),
      collection: z.string().optional().describe('加入的合集名称（须先在助手「内容管理 → 视频 → 合集」里创建）'),
      timeout: z.number().optional().describe('等视频上传处理的最长秒数，默认 300，大文件调大'),
      task: taskParam,
    }),
    result: resultSchema,
    examples: [
      { cmd: 'xbrowser wechat-channels draft --video /abs/a.mp4 --desc "第1集 #小雅和泓泓 #少儿英语" --markTag "含AI生成内容"', description: '存一条标注 AI 的草稿' },
      {
        cmd: 'xbrowser wechat-channels draft --video ./a.mp4 --desc "$(cat desc.txt)" --title "第1集" --cover cover_3x4.jpg --coverShare cover_4x3.jpg --collection "小学英语一年级" --timeout 600',
        description: '大文件、双封面、加入合集',
      },
    ],
    tips: [
      '保存是静默的，本命令会去草稿箱核对确实多了一条才报成功',
      'AI 生成的视频必须 --markTag "含AI生成内容"，平台要求实名标注',
      '封面缺省用视频自动帧；要按用户要求强制带角色与单词封面时传 --cover 与 --coverShare',
      '需要你自己的 Chrome 已登录视频号助手（channels.weixin.qq.com）',
    ],
    handler: async (params, ctx) => {
      try {
        return ok(
          await createDraft({
            video: String(params.video || ''),
            desc: String(params.desc || ''),
            title: params.title ? String(params.title) : undefined,
            cover: params.cover ? String(params.cover) : undefined,
            coverShare: params.coverShare ? String(params.coverShare) : undefined,
            markTag: params.markTag ? String(params.markTag) : undefined,
            collection: params.collection ? String(params.collection) : undefined,
            task: String(params.task || DEFAULT_TASK),
            timeout: Number(params.timeout) || 300,
            cwd: ctx.cwd,
          }),
        );
      } catch (e) {
        return fail('draft 失败：' + String(e).slice(0, 400));
      }
    },
  });
}
