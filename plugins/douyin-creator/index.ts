/**
 * 抖音创作者中心插件：上传视频 → 填标题/描述 → 「暂存离开」存为草稿（不发布）。
 *
 * 通道：chrome-bridge 扩展（用户自己的 Chrome + 登录态），后台任务组标签页，不抢前台。
 *
 * 页面坑（2026-12-14 实测，creator.douyin.com）：
 * 1. 上传入口是普通 DOM 的 `input[type=file]`（不在 shadowRoot 里），
 *    用原始 CDP：Runtime.evaluate 拿 objectId → DOM.setFileInputFiles。上传后自动跳到
 *    `/creator-micro/content/post/video?enter_from=publish_page` 编辑页。
 * 2. 编辑页是 React + Semi Design：标题 `input[placeholder^="填写作品标题"]`（≤30 字）、
 *    描述 `.zone-container.editor-kit-container[contenteditable=true]`（≤1000 字）。
 *    React 受控输入必须用 CDP `Input.insertText`（原生 setter + input 事件对它不生效）。
 * 3. 底部两个按钮：「发布」(primary) 和「暂存离开」(cancel-btn)。「暂存离开」= 存草稿，
 *    点完直接跳回上传页、没有确认弹窗；「发布」按钮是 fixed 定位但坐标可能在视口外（y≈1571），
 *    点之前必须 scrollIntoView 再读实时坐标，并用 elementFromPoint 核对没被遮挡。
 * 4. 封面：「选择封面」打开弹窗（页签「设置横封面 / 设置竖封面」，各有一个「上传封面」文件口，
 *    是全页 file input 里第 1、2 个「父节点文字含“上传封面”」的图片口）→ 传图 → 点「完成」。
 *    传成功后封面区不再出现「选择封面」。
 * 5. 自主声明不是下拉而是对话框，**默认勾着「内容为转载信息」**：必须点「内容由AI生成」再点「确定」。
 * 6. 发布时间：「定时发布」是个文字单选，点完出现 `.semi-datepicker` 时间框（placeholder「日期和时间」，
 *    默认填两小时后）。填法：页面里 focus()+select() 后 `Input.insertText`、再回车；直接 insertText 会插进原值中间。
 *    规则：2 小时后 ~ 14 天内。给了 --schedule 才选定时并点「发布」（= 真的定时发布）；否则一律「暂存离开」。
 * 8. 合集是 Semi 下拉（当前账号没有合集时只有「不选择合集」）。
 * 5. 首页读账号：正文里「抖音号：xxx」那一行的上一行就是昵称。
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { fail, ok } from '@dyyz1993/xcli-core';
import { bridgeHttpBase } from '@xbrowser/plugin-kit/bridge-endpoint';

const BASE = 'https://creator.douyin.com';
const HOME_URL = `${BASE}/creator-micro/home`;
const UPLOAD_URL = `${BASE}/creator-micro/content/upload`;
const MANAGE_URL = `${BASE}/creator-micro/content/manage`;
const DEFAULT_TASK = 'douyin-creator';
const OBJECT_GROUP = 'xb-douyin-creator';
const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;
const IMAGE_EXT = /\.(jpe?g|png)$/i;

type Json = Record<string, unknown>;
type AccountState = { url: string; loggedIn: boolean; name: string | null; douyinId: string | null };
type FormState = { url: string; file: boolean; loggedIn: boolean };
type UploadState = { url: string; onEditor: boolean; title: boolean; editor: boolean; progress: string[]; errors: string[] };

/* ---------------- 基础工具（与 wechat-channels 同构） ---------------- */

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*m/g, '');
}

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

function openPage(task: string, url: string): void {
  try {
    cli(['goto', url, '--session', task, '--bridge'], 45_000);
  } catch (e) {
    const msg = String(e);
    if (!/No tab with (given )?id|navigate 失败|页面不可见/.test(msg)) throw e;
    try {
      cli(['session', 'close', '--session', task], 20_000);
    } catch (closeErr) {
      console.error('[douyin-creator] 清理过期会话失败（继续重开）：' + String(closeErr).slice(0, 160));
    }
    cli(['goto', url, '--session', task, '--bridge'], 45_000);
  }
}

function tabIdOf(task: string): number {
  const out = cli(['chrome-bridge', 'tabs', '--task', task], 30_000);
  const re = /id:\s*(\d+)\s*\n\s*title:[^\n]*\n\s*url:\s*([^\n]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(out))) {
    if (m[2].includes('douyin.com')) return Number(m[1]);
  }
  throw new Error(`任务组「${task}」里没有抖音标签页。原始输出：${out.slice(0, 300)}`);
}

async function evalJson<T extends Json>(tabId: number, expression: string): Promise<T> {
  const data = await bridge<{ ok?: boolean; value?: string }>(
    'evaluate',
    { tabId, expression: `(() => { try { return ${expression}; } catch (e) { return JSON.stringify({ error: String((e && e.message) || e) }); } })()` },
    30_000,
  );
  if (data.ok === false) throw new Error('页面脚本执行失败：' + JSON.stringify(data).slice(0, 300));
  if (data.value === undefined || data.value === '') throw new Error('页面没有返回内容（可能正在跳转）');
  const parsed = JSON.parse(data.value) as T & { error?: string };
  if (parsed.error) throw new Error(parsed.error);
  return parsed;
}

async function waitFor<T extends Json>(tabId: number, what: string, expression: string, isDone: (v: T) => boolean, timeoutMs: number, intervalMs = 1500): Promise<T> {
  const t0 = Date.now();
  let last: T | null = null;
  while (Date.now() - t0 < timeoutMs) {
    try {
      last = await evalJson<T>(tabId, expression);
      if (isDone(last)) return last;
    } catch (e) {
      if (String(e).includes('页面结构可能变了')) throw e;
    }
    await sleep(intervalMs);
  }
  throw new Error(`等「${what}」超时（${Math.round(timeoutMs / 1000)} 秒）。最后一次页面状态：${JSON.stringify(last).slice(0, 400)}`);
}

async function keepRendering(tabId: number): Promise<void> {
  await bridge('cdp', { tabId, method: 'Emulation.setFocusEmulationEnabled', params: { enabled: true } }, 15_000).catch((e: unknown) => {
    console.error('[douyin-creator] 开焦点仿真失败（后台标签页可能不渲染）：' + String(e).slice(0, 160));
  });
}

function setTaskStatus(task: string, status: string, state?: 'awaiting-user' | 'needs-human'): void {
  try {
    cli(['chrome-bridge', 'task', '--action', 'status', '--name', task, '--status', status, ...(state ? ['--state', state] : [])], 15_000);
  } catch (e) {
    console.error('[douyin-creator] 更新任务组状态失败（不影响草稿）：' + String(e).slice(0, 160));
  }
}

async function clickBySelector(tabId: number, selector: string, label: string): Promise<void> {
  await evalJson(tabId, `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('找不到「${label}」（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); return JSON.stringify({ ok: true }); })()`);
  await sleep(500);
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = document.querySelector(${JSON.stringify(selector)}); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error(`「${label}」被别的元素挡住了（坐标 ${pt.x},${pt.y}），没点`);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x: pt.x, y: pt.y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
}

async function clickByText(tabId: number, text: string, scope = 'button'): Promise<void> {
  await evalJson(tabId, `(() => { const el = [...document.querySelectorAll(${JSON.stringify(scope)})].find((x) => (x.textContent || '').trim() === ${JSON.stringify(text)}); if (!el) throw new Error('找不到「${text}」（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); return JSON.stringify({ ok: true }); })()`);
  await sleep(500);
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = [...document.querySelectorAll(${JSON.stringify(scope)})].find((x) => (x.textContent || '').trim() === ${JSON.stringify(text)}); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error(`「${text}」被别的元素挡住了（坐标 ${pt.x},${pt.y}），没点`);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x: pt.x, y: pt.y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
}

/** 在元素上聚焦并用 CDP 真实键入（React 受控输入只认这个） */
async function typeInto(tabId: number, selector: string, text: string, label: string): Promise<void> {
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('找不到「${label}」（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error(`「${label}」被挡住了，没点进去`);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x: pt.x, y: pt.y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await sleep(300);
  await bridge('cdp', { tabId, method: 'Input.insertText', params: { text } }, 30_000);
  await sleep(400);
}

/* ---------------- 页面表达式 ---------------- */

const visJs = `const vis = (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; };`;
const bodyTextJs = `const text = (document.body && document.body.innerText || '').replace(/\\s+/g, ' ');`;

const ACCOUNT_STATE = `(() => { ${bodyTextJs} const lines = (document.body && document.body.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean); const idLine = lines.find((l) => /抖音号[:：]/.test(l)) || null; const id = idLine ? (idLine.match(/抖音号[:：]\\s*([A-Za-z0-9_.-]+)/) || [])[1] || null : null; const name = idLine ? lines[lines.indexOf(idLine) - 1] || null : null; const loginWall = /扫码登录|手机号登录|验证码登录|立即登录|短信登录|请登录/.test(text.slice(0, 600)) || /\\/login\\/|passport\\.douyin|\\/login\\?/.test(location.href); return JSON.stringify({ url: location.href, loggedIn: !loginWall && !!id, name, douyinId: id }); })()`;

const FORM_STATE = `(() => { ${visJs} const f = document.querySelector('input[type=file]'); const loginWall = ${JSON.stringify('')} || /\\/login\\/|passport\\.douyin/.test(location.href); return JSON.stringify({ url: location.href, file: !!f, loggedIn: !loginWall }); })()`;

const UPLOAD_STATE = `(() => { ${visJs} ${bodyTextJs} const title = document.querySelector('input[placeholder^="填写作品标题"]'); const editor = document.querySelector('.zone-container.editor-kit-container[contenteditable=true]'); const progress = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && vis(e)).map((e) => (e.textContent || '').trim()).filter((t) => /^(\\d+%|上传中.*|处理中.*|解析中.*|检测中.*|转码中.*|生成中.*)$/.test(t)).slice(0, 4); const errors = [...document.querySelectorAll('[class*=error], [class*=Error], [class*=fail]')].filter(vis).map((e) => (e.textContent || '').trim().slice(0, 80)).filter(Boolean).slice(0, 5); return JSON.stringify({ url: location.href, onEditor: /\\/content\\/post\\/video/.test(location.href), title: !!title, editor: !!editor, progress, errors }); })()`;

const DRAFTS_STATE = `(() => { ${visJs} ${bodyTextJs} const items = [...document.querySelectorAll('[class*=video-card], [class*=videoCard], [class*=draft-item], [class*=draftItem], .video-card, tr')].filter(vis).map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 160)).filter(Boolean); const tabs = [...document.querySelectorAll('[role=tab], .tab-item, [class*=tab]')].filter(vis).map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim()).filter((t) => t && t.length <= 12); return JSON.stringify({ url: location.href, items: items.slice(0, 12), tabs: [...new Set(tabs)].slice(0, 12), loaded: !!text }); })()`;

/* ---------------- 流程 ---------------- */

async function readAccount(task: string): Promise<AccountState> {
  openPage(task, HOME_URL);
  const tabId = tabIdOf(task);
  const s = await waitFor<AccountState>(tabId, '抖音首页账号信息', ACCOUNT_STATE, (v) => v.loggedIn || v.url.includes('login') || v.url.includes('passport'), 20_000);
  if (!s.loggedIn) throw new Error(`当前未登录抖音创作者中心（${s.url}）。请先在自己的 Chrome 里登录 creator.douyin.com`);
  return s;
}

async function setVideoFile(tabId: number, absFile: string): Promise<void> {
  const got = await bridge<{ ok?: boolean; data?: { result?: { objectId?: string } } }>(
    'cdp',
    { tabId, method: 'Runtime.evaluate', params: { expression: `document.querySelector('input[type=file]')`, returnByValue: false, objectGroup: OBJECT_GROUP } },
    30_000,
  );
  const objectId = got?.data?.result?.objectId;
  if (!objectId) throw new Error('没找到视频上传框（页面结构可能变了）');
  try {
    await bridge('cdp', { tabId, method: 'DOM.setFileInputFiles', params: { files: [absFile], objectId } }, 60_000);
  } finally {
    await bridge('cdp', { tabId, method: 'Runtime.releaseObjectGroup', params: { objectGroup: OBJECT_GROUP } }, 15_000).catch(() => {
      console.error('[douyin-creator] 释放 CDP 对象组失败（不影响上传）');
    });
  }
}

/** 按可见文字点一个“叶子”元素（允许带图标子元素；同文字取页面上第一个可见的） */
async function clickLeaf(tabId: number, text: string, label = text): Promise<void> {
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = [...document.querySelectorAll('*')].find((e) => e.children.length <= 3 && (e.textContent || '').trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width > 0); if (!el) throw new Error('找不到「${label}」（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at) || at.contains(el)) }); })()`,
  );
  if (!pt.on) throw new Error(`「${label}」被别的元素挡住了（坐标 ${pt.x},${pt.y}），没点`);
  await sleep(500);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x: pt.x, y: pt.y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 } }, 15_000);
  await sleep(1200);
}

async function pressKey(tabId: number, key: string, code: string, vk: number): Promise<void> {
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyDown', key, code, windowsVirtualKeyCode: vk } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', key, code, windowsVirtualKeyCode: vk } }, 15_000);
}

/** 封面弹窗里的第 n 个图片上传口（横 = 0，竖 = 1） */
async function setCoverFile(tabId: number, absFile: string, nth: number): Promise<void> {
  const got = await bridge<{ ok?: boolean; data?: { result?: { objectId?: string } } }>(
    'cdp',
    {
      tabId,
      method: 'Runtime.evaluate',
      params: {
        expression: `(() => { const list = [...document.querySelectorAll('input[type=file]')].filter((f) => /image/.test(f.accept) && /上传封面/.test((f.parentElement && f.parentElement.parentElement && f.parentElement.parentElement.innerText) || '')); return list[${nth}]; })()`,
        returnByValue: false,
        objectGroup: OBJECT_GROUP,
      },
    },
    30_000,
  );
  const objectId = got?.data?.result?.objectId;
  if (!objectId) throw new Error(`没找到封面弹窗里的第 ${nth + 1} 个上传口（页面结构可能变了）`);
  try {
    await bridge('cdp', { tabId, method: 'DOM.setFileInputFiles', params: { files: [absFile], objectId } }, 60_000);
  } finally {
    await bridge('cdp', { tabId, method: 'Runtime.releaseObjectGroup', params: { objectGroup: OBJECT_GROUP } }, 15_000).catch(() => {});
  }
}

const COVER_STATE = `(() => { const t = (document.body.innerText || ''); const i = t.indexOf('设置封面'); const j = t.indexOf('添加合集'); const s = i >= 0 && j > i ? t.slice(i, j) : ''; const h = s.indexOf('横封面4:3'); const v = s.indexOf('竖封面3:4'); const modal = [...document.querySelectorAll('*')].some((e) => e.children.length === 0 && (e.textContent || '').trim() === '设置横封面' && e.getBoundingClientRect().width > 0); return JSON.stringify({ h: h >= 0 && v > h ? s.slice(h, v) : '', v: v >= 0 ? s.slice(v) : '', modal, busy: /上传中|检测中\\d+%|处理中/.test(s) }); })()`;

/** 上传横封面（可选竖封面）。成功 = 封面区对应位置不再显示「选择封面」 */
async function uploadCover(tabId: number, hFile: string, vFile?: string): Promise<{ horizontal: boolean; vertical: boolean | null }> {
  await clickLeaf(tabId, '选择封面', '选择封面（横封面）');
  const open = await waitFor<Json>(tabId, '封面弹窗', COVER_STATE, (v) => v.modal === true, 15_000, 800);
  if (!open.modal) throw new Error('点「选择封面」后弹窗没出来（页面结构可能变了）');
  await setCoverFile(tabId, hFile, 0);
  await waitFor<Json>(tabId, '横封面上传', COVER_STATE, (v) => v.busy !== true, 40_000, 1500).catch(() => {});
  await sleep(2500);
  if (vFile) {
    await clickLeaf(tabId, '设置竖封面', '「设置竖封面」页签');
    await sleep(1500);
    await setCoverFile(tabId, vFile, 1);
    await waitFor<Json>(tabId, '竖封面上传', COVER_STATE, (v) => v.busy !== true, 40_000, 1500).catch(() => {});
    await sleep(2500);
  }
  await clickLeaf(tabId, '完成', '封面弹窗的「完成」');
  await sleep(2500);
  const s = await evalJson<Json>(tabId, COVER_STATE);
  const horizontal = !!s.h && !/选择封面/.test(String(s.h));
  const vertical = vFile ? !!s.v && !/选择封面/.test(String(s.v)) : null;
  if (!horizontal || vertical === false) throw new Error(`封面上传后页面仍显示「选择封面」（横 ${horizontal}，竖 ${vertical}）——封面图可能不合规（横 4:3、竖 3:4，jpg/png）`);
  return { horizontal, vertical };
}

/** 自主声明：对话框里选「内容由AI生成」→ 确定。默认勾的是「转载」，所以每条都必须显式选 */
async function setAiDeclaration(tabId: number): Promise<void> {
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = [...document.querySelectorAll('[class^="selectBox-"]')].find((e) => { const s = e.closest('section'); return s && (s.innerText || '').trim().startsWith('自主声明') && e.getBoundingClientRect().width > 0; }); if (!el) throw new Error('找不到「自主声明」选择框（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error('「自主声明」被别的元素挡住了，没点');
  await sleep(500);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type, x: pt.x, y: pt.y, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }) } }, 15_000);
  }
  await sleep(1500);
  await clickLeaf(tabId, '内容由AI生成');
  await clickLeaf(tabId, '确定', '声明对话框的「确定」');
  const s = await evalJson<{ text: string }>(tabId, `(() => { const t = document.body.innerText || ''; const i = t.indexOf('自主声明'); return JSON.stringify({ text: t.slice(i, i + 40).replace(/\\n/g, ' ') }); })()`);
  if (!/内容由AI生成/.test(s.text)) throw new Error(`自主声明没选上，页面显示：${s.text}`);
}

async function selectCollection(tabId: number, name: string): Promise<void> {
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = [...document.querySelectorAll('.semi-select')].find((e) => /合集/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 0); if (!el) throw new Error('找不到「添加合集」下拉（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at)) }); })()`,
  );
  if (!pt.on) throw new Error('「添加合集」被挡住了，没点');
  await sleep(500);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type, x: pt.x, y: pt.y, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }) } }, 15_000);
  }
  await sleep(1500);
  await clickLeaf(tabId, name, `合集「${name}」`);
  await pressKey(tabId, 'Escape', 'Escape', 27).catch(() => {});
}

/** 定时时间：接受 YYYY-MM-DD HH:mm 或 auto（= 两小时后过 10 分钟，取整到 5 分钟）。抖音规则：2 小时后 ~ 14 天内 */
function resolveSchedule(input: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (/^auto$/i.test(input)) {
    const d = new Date(now.getTime() + 130 * 60_000);
    d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
    return fmt(d);
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(input.trim());
  if (!m) throw new Error('定时时间要写成「YYYY-MM-DD HH:mm」，例如 2026-12-16 18:00；或写 auto');
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  if (Number.isNaN(+d)) throw new Error(`定时时间不合法：${input}`);
  const min = now.getTime() + 125 * 60_000;
  const max = now.getTime() + 14 * 24 * 3600_000;
  if (d.getTime() < min) throw new Error(`定时时间 ${input} 太近：抖音要求至少 2 小时后`);
  if (d.getTime() > max) throw new Error(`定时时间 ${input} 太远：抖音最多 14 天内`);
  return fmt(d);
}

async function setSchedule(tabId: number, when: string): Promise<void> {
  await clickLeaf(tabId, '定时发布', '「定时发布」');
  // 不用页面脚本去 focus()/select()（护栏会判成模拟事件）：真实点击时间框 + 浏览器级「全选」命令，再键入
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const i = [...document.querySelectorAll('input')].find((x) => x.placeholder === '日期和时间'); if (!i) throw new Error('选了「定时发布」但没出现时间框（页面结构可能变了）'); i.scrollIntoView({ block: 'center' }); const r = i.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: at === i }); })()`,
  );
  if (!pt.on) throw new Error('定时时间框被别的元素挡住了，没点进去');
  await sleep(500);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type, x: pt.x, y: pt.y, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }) } }, 15_000);
  }
  await sleep(500);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'rawKeyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4, commands: ['selectAll'] } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4 } }, 15_000);
  await sleep(400);
  await bridge('cdp', { tabId, method: 'Input.insertText', params: { text: when } }, 30_000);
  await sleep(600);
  await pressKey(tabId, 'Enter', 'Enter', 13);
  await sleep(1200);
  const v = await evalJson<{ val: string }>(tabId, `(() => { const i = [...document.querySelectorAll('input')].find((x) => x.placeholder === '日期和时间'); return JSON.stringify({ val: i ? i.value : '' }); })()`);
  if (v.val !== when) throw new Error(`定时时间没填进去：页面显示「${v.val}」，应为「${when}」`);
}

/** 保存草稿 = 点「暂存离开」。保存成功页面直接跳回上传页，这是唯一的成功信号 */
async function saveDraftAndVerify(tabId: number, task: string): Promise<{ ms: number }> {
  const t0 = Date.now();
  setTaskStatus(task, '暂存草稿');
  await clickByText(tabId, '暂存离开');
  const s = await waitFor<{ url: string }>(tabId, '跳回上传页（草稿已暂存）', `JSON.stringify({ url: location.href })`, (v) => !v.url.includes('/content/post/video'), 20_000, 800);
  if (!s.url.includes('/content/upload') && !s.url.includes('/creator-micro')) throw new Error(`暂存后跳到了意外的页面：${s.url}`);
  return { ms: Date.now() - t0 };
}

type DraftInput = {
  video: string;
  desc: string;
  title?: string;
  task: string;
  timeout: number;
  cwd: string;
  cover?: string;
  coverVertical?: string;
  aiTag: boolean;
  collection?: string;
  schedule?: string;
  dryRun?: boolean;
};

async function createDraft(input: DraftInput) {
  if (!input.desc.trim()) throw new Error('作品描述不能为空');
  const abs = (rel?: string, what = '文件') => {
    if (!rel) return undefined;
    const f = path.resolve(input.cwd, rel);
    if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`找不到${what}：${f}`);
    if (!IMAGE_EXT.test(f)) throw new Error(`封面要是 jpg / png：${path.basename(f)}`);
    return f;
  };
  const cover = abs(input.cover, '横封面（4:3）');
  const coverVertical = abs(input.coverVertical, '竖封面（3:4）');
  const schedule = input.schedule ? resolveSchedule(input.schedule) : undefined;
  const file = path.resolve(input.cwd, input.video);
  if (!existsSync(file)) throw new Error(`找不到视频文件：${file}`);
  if (!statSync(file).isFile()) throw new Error(`不是文件：${file}`);
  if (!VIDEO_EXT.test(file)) throw new Error(`抖音只收视频文件（mp4 / m4v / mov / webm）：${path.basename(file)}`);

  await ensureBridge();
  const account = await readAccount(input.task);
  let tabId = tabIdOf(input.task);
  openPage(input.task, UPLOAD_URL);
  await sleep(1000); // 等上传页脚本挂好
  await keepRendering(tabId);
  const form = await waitFor<FormState>(tabId, '上传页上传框', FORM_STATE, (v) => v.file, 20_000, 1000);
  if (!form.file) throw new Error('上传页没有上传框');
  await sleep(1200);

  setTaskStatus(input.task, `上传 ${path.basename(file)}`);
  await setVideoFile(tabId, file);
  // 上传后自动跳编辑页；编辑页出现标题框和描述框就算上传流程走通（抖音边传边编辑）
  const up = await waitFor<UploadState>(tabId, '编辑页表单', UPLOAD_STATE, (v) => v.onEditor && v.title && v.editor, input.timeout * 1000, 2500);
  if (up.errors.length) throw new Error(`上传被拒绝：${up.errors.join('；')}`);
  await sleep(2500); // 等上传 + 检测跑完一部分
  await keepRendering(tabId);

  const title = (input.title || input.desc.split('\n')[0].replace(/#.*$/, '').trim()).slice(0, 30);
  if (title) {
    await typeInto(tabId, 'input[placeholder^="填写作品标题"]', title, '作品标题');
  }
  // 描述以 #话题 结尾时「话题联想」浮层会一直开着，正好盖住下面的「选择封面」，Esc 也收不掉；补一个空格就收掉
  await typeInto(tabId, '.zone-container.editor-kit-container[contenteditable=true]', input.desc + (/#\S+$/.test(input.desc.trimEnd()) ? ' ' : ''), '作品描述');
  await sleep(800);
  const sug = await evalJson<{ open: boolean }>(tabId, `JSON.stringify({ open: [...document.querySelectorAll('[class*="mention-suggest"]')].some((e) => e.getBoundingClientRect().width > 0) })`);
  if (sug.open) throw new Error('描述输完后「话题联想」浮层还开着，会挡住下面的开关（页面结构可能变了）');

  // 等视频传完、检测跑完再动下面的开关（还在上传就定时发布会被拒）
  await waitFor<UploadState>(tabId, '视频上传与检测', UPLOAD_STATE, (v) => !(v.progress || []).some((p) => /上传中|处理中|解析中|转码中|生成中/.test(p)), input.timeout * 1000, 3000).catch(() => {});

  const applied: Record<string, unknown> = {};
  if (cover) applied.cover = await uploadCover(tabId, cover, coverVertical);
  if (input.collection) {
    await selectCollection(tabId, input.collection);
    applied.collection = input.collection;
  }
  if (input.aiTag) {
    await setAiDeclaration(tabId);
    applied.aiTag = '内容由AI生成';
  }
  if (schedule) {
    await setSchedule(tabId, schedule);
    applied.schedule = schedule;
  }

  const base = {
    account: { name: account.name, douyinId: account.douyinId },
    video: { file, sizeMb: Number((statSync(file).size / 1048576).toFixed(1)) },
    title,
    descLength: input.desc.length,
    applied,
    manageUrl: MANAGE_URL,
  };
  if (input.dryRun) {
    return { ...base, mode: 'dry-run', note: '试跑：表单都填好了（见 applied），没点任何保存/发布按钮。页面留在编辑页，可以人工核对' };
  }
  if (!schedule) {
    const saved = await saveDraftAndVerify(tabId, input.task);
    setTaskStatus(input.task, '草稿已暂存，待你确认', 'awaiting-user');
    return { ...base, mode: 'draft', savedMs: saved.ms, note: '已点「暂存离开」存为草稿（页面跳回上传页即成功）。草稿在 creator.douyin.com → 内容管理 → 草稿箱；发表请在那里点' };
  }
  // 定时发布：选了定时时间后点「发布」= 到点自动发。这是唯一会真发出去的分支
  setTaskStatus(input.task, `定时发布 ${schedule}`, 'awaiting-user');
  await clickByText(tabId, '发布');
  const done = await waitFor<{ url: string; text: string }>(
    tabId,
    '定时发布提交',
    `JSON.stringify({ url: location.href, text: (document.body.innerText || '').slice(0, 600) })`,
    (v) => !v.url.includes('/content/post/video') || /发布成功|定时发布成功|已设置定时|作品管理/.test(v.text),
    60_000,
    1500,
  );
  setTaskStatus(input.task, `已设置定时发布 ${schedule}`, 'awaiting-user');
  return { ...base, mode: 'schedule', note: `已提交定时发布，将于 ${schedule} 自动发出。要改时间去 creator.douyin.com → 内容管理 → 作品管理` };
}

/* ---------------- 站点注册 ---------------- */

const resultSchema = z.object({ ok: z.boolean(), content: z.string().optional() }).passthrough();
const taskParam = z.string().optional().describe('浏览器里的任务组名，默认 douyin-creator');

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'douyin-creator',
    url: BASE,
    description: '抖音创作者中心：上传视频暂存为草稿（不发布；用户 Chrome 登录态，后台标签页）',
    requiresLogin: false,
    isLogin: async () => {
      try {
        const status = await bridgeStatus();
        if (!status.running) return false;
        const tabId = tabIdOf(DEFAULT_TASK);
        const s = await evalJson<{ url: string }>(tabId, 'JSON.stringify({ url: location.href })');
        return s.url.includes('douyin.com');
      } catch (e) {
        const msg = String(e);
        if (msg.includes('没有抖音标签页')) return false;
        console.error('[douyin-creator] 登录态探针：' + msg.slice(0, 160));
        return false;
      }
    },
  });

  site.command('status', {
    description: '登录态 + 抖音昵称 / 抖音号',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({ task: taskParam }),
    result: resultSchema,
    handler: async (params) => {
      try {
        await ensureBridge();
        const a = await readAccount(String(params.task || DEFAULT_TASK));
        return ok({ loggedIn: true, name: a.name, douyinId: a.douyinId, url: a.url });
      } catch (e) {
        return fail('status 失败：' + String(e).slice(0, 300));
      }
    },
  });

  site.command('drafts', {
    description: '内容管理页的作品/草稿列表（只读）',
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
        openPage(task, MANAGE_URL);
        const d = await waitFor<Json>(tabId, '内容管理页', DRAFTS_STATE, (v) => v.loaded === true, 20_000);
        return ok({ tabs: d.tabs, items: d.items, url: MANAGE_URL });
      } catch (e) {
        return fail('drafts 失败：' + String(e).slice(0, 300));
      }
    },
  });

  site.command('draft', {
    description: '上传视频：填标题/描述 → 封面（横 4:3 + 竖 3:4）→ 合集 → 自主声明「内容由AI生成」→ 存草稿；给 --schedule 则定时发布',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({
      video: z.string().describe('视频文件路径（mp4 / m4v / mov / webm）'),
      desc: z.string().describe('作品描述，可换行；话题写成 #话题（建议 2–3 个）'),
      title: z.string().optional().describe('作品标题（≤30 字；默认取描述第一行）'),
      cover: z.string().optional().describe('横封面（jpg/png，4:3）'),
      coverVertical: z.string().optional().describe('竖封面（jpg/png，3:4）'),
      collection: z.string().optional().describe('加入合集（须该账号已建此合集）'),
      aiTag: z.boolean().optional().describe('勾选自主声明「内容由AI生成」，默认 true'),
      schedule: z.string().optional().describe('定时发布：YYYY-MM-DD HH:mm 或 auto（两小时后）。不传 = 只存草稿。给了就会真的提交定时发布'),
      dryRun: z.boolean().optional().describe('试跑：把表单都填好但不点保存/发布，用于核对'),
      timeout: z.number().optional().describe('等视频上传处理的最长秒数，默认 300'),
      task: taskParam,
    }),
    result: resultSchema,
    examples: [
      { cmd: 'xbrowser douyin-creator draft --json --video /abs/a.mp4 --title "标题" --desc "描述 #少儿英语" --cover /abs/c4x3.jpg --coverVertical /abs/c3x4.jpg', description: '带封面和 AI 声明存一条草稿' },
      { cmd: 'xbrowser douyin-creator draft --json --video /abs/a.mp4 --desc "描述" --cover /abs/c4x3.jpg --coverVertical /abs/c3x4.jpg --schedule "2026-12-16 18:00"', description: '定时到 2026-12-16 18:00 发布' },
      { cmd: 'xbrowser douyin-creator draft --json --video /abs/a.mp4 --desc "描述" --schedule auto --dryRun', description: '试跑：填好定时表单但不提交' },
    ],
    tips: ['不传 --schedule = 只存草稿（「暂存离开」），传了 = 真的提交定时发布（点「发布」）', '自主声明默认勾「内容由AI生成」（抖音默认是「转载」，必须显式改）', '定时规则：至少 2 小时后、最多 14 天内', '需要自己的 Chrome 已登录抖音创作者中心'],
    handler: async (params, ctx) => {
      try {
        return ok(await createDraft({
          video: String(params.video || ''),
          desc: String(params.desc || ''),
          title: params.title ? String(params.title) : undefined,
          cover: params.cover ? String(params.cover) : undefined,
          coverVertical: params.coverVertical ? String(params.coverVertical) : undefined,
          collection: params.collection ? String(params.collection) : undefined,
          aiTag: params.aiTag === undefined ? true : Boolean(params.aiTag),
          schedule: params.schedule ? String(params.schedule) : undefined,
          dryRun: Boolean(params.dryRun),
          task: String(params.task || DEFAULT_TASK),
          timeout: Number(params.timeout) || 300,
          cwd: ctx.cwd,
        }));
      } catch (e) {
        return fail('draft 失败：' + String(e).slice(0, 400));
      }
    },
  });
}
