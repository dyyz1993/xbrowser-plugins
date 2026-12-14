/**
 * 小红书创作服务平台插件：上传视频 → 填标题/正文 → 内容声明「笔记含AI合成内容」→ 「暂存离开」存草稿；给 --schedule 则定时发布。
 *
 * 通道：chrome-bridge 扩展（用户自己的 Chrome + 登录态），后台任务组标签页，不抢前台。
 *
 * 页面坑（2026-12-15 实测，creator.xiaohongshu.com，Vue3 + 红书自己的 d-* 组件库）：
 * 1. 上传入口 `input.upload-input[type=file]`，用原始 CDP：Runtime.evaluate 拿 objectId → DOM.setFileInputFiles。传完原地进编辑态。
 * 2. 标题 `input[placeholder="填写标题会有更多赞哦"]`（≤20 字）；正文 `.tiptap.ProseMirror[contenteditable=true]`。
 *    输入用：真实点击 → rawKeyDown Cmd+A（commands:['selectAll']）→ Input.insertText。
 * 3. 页面是平滑滚动：scrollIntoView 之后必须等 ~800ms 再读坐标，否则拿到滚动途中的旧坐标、点不中。
 * 4. 引导浮层（PK 封面介绍）带「我知道了」按钮，会挡住下面的控件，先点掉。
 * 5. 「添加内容类型声明」是 `.d-select` 下拉（d-dropdown-content 里 d-option-name），选项有：
 *    虚构演绎，仅供娱乐 / 笔记含AI合成内容 / 内容包含营销广告 / 内容来源声明。默认为空，AI 内容要显式选。
 * 6. 「更多设置 → 定时发布」是 `.post-time-switch-container .d-switch` 开关；打开后出现只读样式的时间框
 *    （值形如 2026-12-15 06:15，默认一小时后），同样「点击 → Cmd+A → 键入 → 回车」可改，日历面板会同步高亮。
 *    规则：1 小时后 ~ 14 天内。开关打开后底部主按钮从「发布」变成「定时发布」。
 * 7. 底部「暂存离开」= 存草稿；「发布 / 定时发布」会真发，只有显式给 --schedule 才碰。
 * 8. 底部「暂存离开 / 发布 / 定时发布」在关闭的 shadow DOM 里（xhs-publish-btn）：走无障碍树找节点 → 解析成元素 → 核对文字和坐标再点。
 * 9. 封面编辑器（封面图上的「编辑封面」）在后台标签页里打不开（视频缩略图是黑的，后台页不解码视频），
 *    所以暂不支持自定义封面，默认取视频第一帧。
 * 10. 首页读账号：正文第一行「创作服务平台」，第二行就是昵称。
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { fail, ok } from '@dyyz1993/xcli-core';
import { bridgeHttpBase } from '@xbrowser/plugin-kit/bridge-endpoint';


const BASE = 'https://creator.xiaohongshu.com';
const HOME_URL = `${BASE}/new/home`;
const PUBLISH_URL = `${BASE}/publish/publish`;
const MANAGE_URL = `${BASE}/new/note-manager`;
const DEFAULT_TASK = 'xiaohongshu-creator';
const OBJECT_GROUP = 'xb-xiaohongshu-creator';
const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;

type Json = Record<string, unknown>;
type AccountState = { url: string; loggedIn: boolean; name: string | null };
type FormState = { url: string; file: boolean; loggedIn: boolean };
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
      console.error('[xiaohongshu-creator] 清理过期会话失败（继续重开）：' + String(closeErr).slice(0, 160));
    }
    cli(['goto', url, '--session', task, '--bridge'], 45_000);
  }
}

function tabIdOf(task: string): number {
  const out = cli(['chrome-bridge', 'tabs', '--task', task], 30_000);
  const re = /id:\s*(\d+)\s*\n\s*title:[^\n]*\n\s*url:\s*([^\n]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(out))) {
    if (m[2].includes('xiaohongshu.com')) return Number(m[1]);
  }
  throw new Error(`任务组「${task}」里没有小红书标签页。原始输出：${out.slice(0, 300)}`);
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
    console.error('[xiaohongshu-creator] 开焦点仿真失败（后台标签页可能不渲染）：' + String(e).slice(0, 160));
  });
}

function setTaskStatus(task: string, status: string, state?: 'awaiting-user' | 'needs-human'): void {
  try {
    cli(['chrome-bridge', 'task', '--action', 'status', '--name', task, '--status', status, ...(state ? ['--state', state] : [])], 15_000);
  } catch (e) {
    console.error('[xiaohongshu-creator] 更新任务组状态失败（不影响草稿）：' + String(e).slice(0, 160));
  }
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

const ACCOUNT_STATE = `(() => { const lines = (document.body && document.body.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean); const name = lines[0] === '创作服务平台' ? (lines[1] || null) : null; const loginWall = /扫码登录|手机号登录|验证码登录|立即登录|登录后|请登录/.test((document.body && document.body.innerText || '').slice(0, 400)) || /login|passport/.test(location.href); return JSON.stringify({ url: location.href, loggedIn: !loginWall && !!name, name }); })()`;

const FORM_STATE = `(() => { const f = document.querySelector('input.upload-input[type=file], input[type=file][accept*="mp4"]'); const loginWall = /login|passport/.test(location.href); return JSON.stringify({ url: location.href, file: !!f, loggedIn: !loginWall }); })()`;

const EDITOR_STATE = `(() => { ${visJs} const title = document.querySelector('input[placeholder="填写标题会有更多赞哦"]'); const body = document.querySelector('.tiptap.ProseMirror[contenteditable=true]'); const videoName = [...document.querySelectorAll('*')].some((e) => e.children.length === 0 && /\\.mp4$|\\.mov$/.test((e.textContent || '').trim()) && vis(e)); const uploadPct = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && vis(e)).map((e) => (e.textContent || '').trim()).filter((t) => /^(\\d+%|上传中.*|解析中.*|转码中.*|处理中.*)$/.test(t)).slice(0, 3); const sel = [...document.querySelectorAll('.d-select')].filter(vis).map((e) => (e.innerText || '').trim()).filter((t) => /声明|AI合成|虚构演绎|营销广告/.test(t)); const date = [...document.querySelectorAll('input')].find((i) => /^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$/.test(i.value) && vis(i)); const sw = document.querySelector('.post-time-switch-container .d-switch'); const btns = [...document.querySelectorAll('button, [class*=btn]')].filter((e) => vis(e) && e.children.length <= 2).map((e) => (e.textContent || '').trim()).filter((t) => /^(暂存离开|发布|定时发布)$/.test(t)); const tips = [...document.querySelectorAll('button, [class*=btn]')].filter((e) => vis(e) && (e.textContent || '').trim() === '我知道了').length; return JSON.stringify({ url: location.href, title: !!title, body: !!body, videoName, uploadPct, declaration: sel[0] || null, date: date ? date.value : null, scheduleOn: !!sw, btns: [...new Set(btns)], tips }); })()`;

/* ---------------- 流程 ---------------- */

async function readAccount(task: string): Promise<AccountState> {
  openPage(task, HOME_URL);
  const tabId = tabIdOf(task);
  const s = await waitFor<AccountState>(tabId, '小红书账号信息', ACCOUNT_STATE, (v) => v.loggedIn || v.url.includes('login'), 25_000);
  if (!s.loggedIn) throw new Error(`当前未登录小红书创作服务平台（${s.url}）。请先在自己的 Chrome 里登录 creator.xiaohongshu.com`);
  return s;
}

async function setVideoFile(tabId: number, absFile: string): Promise<void> {
  const got = await bridge<{ ok?: boolean; data?: { result?: { objectId?: string } } }>(
    'cdp',
    { tabId, method: 'Runtime.evaluate', params: { expression: `document.querySelector('input.upload-input[type=file]')`, returnByValue: false, objectGroup: OBJECT_GROUP } },
    30_000,
  );
  const objectId = got?.data?.result?.objectId;
  if (!objectId) throw new Error('没找到视频上传框（页面结构可能变了）');
  try {
    await bridge('cdp', { tabId, method: 'DOM.setFileInputFiles', params: { files: [absFile], objectId } }, 60_000);
  } finally {
    await bridge('cdp', { tabId, method: 'Runtime.releaseObjectGroup', params: { objectGroup: OBJECT_GROUP } }, 15_000).catch(() => {});
  }
}

/**
 * 先滚到目标位置，等平滑滚动停稳（约 800ms）再读坐标点击。
 * 小红书页面是平滑滚动：滚完立刻读坐标会拿到滚动途中的旧位置，点不中（2026-12-15 实测开关、下拉都这样）
 */
async function scrollAndPoint(tabId: number, findExpr: string, label: string): Promise<{ x: number; y: number }> {
  await evalJson(tabId, `(() => { const el = ${findExpr}; if (!el) throw new Error('找不到「${label}」（页面结构可能变了）'); el.scrollIntoView({ block: 'center' }); return JSON.stringify({ ok: true }); })()`);
  await sleep(900);
  const pt = await evalJson<{ x: number; y: number; on: boolean }>(
    tabId,
    `(() => { const el = ${findExpr}; const r = el.getBoundingClientRect(); const x = Math.round(r.left + r.width / 2); const y = Math.round(r.top + r.height / 2); const at = document.elementFromPoint(x, y); return JSON.stringify({ x, y, on: !!at && (at === el || el.contains(at) || at.contains(el)) }); })()`,
  );
  if (!pt.on) throw new Error(`「${label}」被别的元素挡住了（坐标 ${pt.x},${pt.y}），没点`);
  return pt;
}

async function mouseClick(tabId: number, x: number, y: number): Promise<void> {
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x, y } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mousePressed', x, y, button: 'left', clickCount: 1 } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchMouseEvent', params: { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 } }, 15_000);
  await sleep(1200);
}

/** 按可见文字点一个叶子元素（取页面上第一个可见的） */
const leafExpr = (text: string): string => `[...document.querySelectorAll('*')].find((e) => e.children.length <= 3 && (e.textContent || '').trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width > 0)`;

async function clickLeaf(tabId: number, text: string, label = text): Promise<void> {
  const pt = await scrollAndPoint(tabId, leafExpr(text), label);
  await mouseClick(tabId, pt.x, pt.y);
}

async function pressKey(tabId: number, key: string, code: string, vk: number, extra: Record<string, unknown> = {}): Promise<void> {
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, ...extra } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, ...extra } }, 15_000);
}

/** 点击一个输入框，全选后键入（不用页面脚本 focus()/select()，护栏会判成模拟事件） */
async function typeIntoByExpr(tabId: number, findExpr: string, text: string, label: string): Promise<void> {
  const pt = await scrollAndPoint(tabId, findExpr, label);
  await mouseClick(tabId, pt.x, pt.y);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'rawKeyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4, commands: ['selectAll'] } }, 15_000);
  await bridge('cdp', { tabId, method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4 } }, 15_000);
  await sleep(300);
  await bridge('cdp', { tabId, method: 'Input.insertText', params: { text } }, 30_000);
  await sleep(600);
}

/**
 * 底部「暂存离开 / 发布 / 定时发布」在关闭的 shadow DOM 里（自定义元素 xhs-publish-btn），
 * 页面脚本和按文字点击都穿不透。无障碍树能穿透：先从无障碍树按「角色=按钮 + 名字」找到节点，
 * 再把节点解析成元素、读它的真实文字和坐标，**文字对得上才点**——旁边就是「发布」，点偏了会真发出去。
 */
async function clickShadowButton(tabId: number, text: string): Promise<void> {
  const cdp = async <T = unknown>(method: string, params: Json): Promise<T> => {
    const r = await bridge<{ ok?: boolean; data?: T }>('cdp', { tabId, method, params }, 30_000);
    if (!r || r.ok === false) throw new Error(`CDP ${method} 失败：${JSON.stringify(r).slice(0, 200)}`);
    return (r.data ?? r) as T;
  };
  await cdp('Accessibility.enable', {});
  const tree = await cdp<{ nodes: Array<{ role?: { value?: string }; name?: { value?: string } | string; ignored?: boolean; backendDOMNodeId?: number }> }>('Accessibility.getFullAXTree', {});
  const nameOf = (n: { name?: { value?: string } | string }): string => (typeof n.name === 'object' && n.name ? n.name.value : String(n.name || '')) || '';
  const all = (tree.nodes || []).filter((n) => n.role && n.role.value === 'button' && !n.ignored && n.backendDOMNodeId);
  const node = all.find((n) => nameOf(n) === text);
  if (!node) throw new Error(`底部操作栏里没有「${text}」按钮（现有：${all.map(nameOf).filter(Boolean).join(' / ')}）`);
  const res = await cdp<{ object?: { objectId?: string } }>('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId });
  const objectId = res.object && res.object.objectId;
  if (!objectId) throw new Error(`「${text}」按钮解析不出来（页面结构可能变了）`);
  const out = await cdp<{ result?: { value?: string } }>(
    'Runtime.callFunctionOn',
    {
      objectId,
      functionDeclaration: 'function(){ const r=this.getBoundingClientRect(); return JSON.stringify({ text:(this.textContent||"").trim(), x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height }); }',
      returnByValue: true,
    },
  );
  await cdp('Runtime.releaseObject', { objectId }).catch(() => {});
  const box = JSON.parse(String(out.result && out.result.value || '{}')) as { text?: string; x: number; y: number; w: number; h: number };
  if (box.text !== text) throw new Error(`「${text}」按钮位置上读到的文字是「${box.text}」，没点`);
  if (!(box.w > 20 && box.h > 10)) throw new Error(`「${text}」按钮尺寸异常（${box.w}×${box.h}），没点`);
  await mouseClick(tabId, Math.round(box.x), Math.round(box.y));
}

/** 内容类型声明：下拉里选「笔记含AI合成内容」 */
async function setAiDeclaration(tabId: number): Promise<void> {
  const sel = `[...document.querySelectorAll('.d-select')].find((e) => /内容类型声明/.test(e.innerText || '') && e.getBoundingClientRect().width > 0)`;
  const pt = await scrollAndPoint(tabId, sel, '添加内容类型声明');
  await mouseClick(tabId, pt.x, pt.y);
  await waitFor<Json>(tabId, '声明下拉', `JSON.stringify({ n: [...document.querySelectorAll('.d-dropdown-content .d-option-name')].filter((e) => e.getBoundingClientRect().width > 0).length })`, (v) => Number(v.n) > 0, 10_000, 600);
  await clickLeaf(tabId, '笔记含AI合成内容');
  const s = await evalJson<Json>(tabId, EDITOR_STATE);
  if (!/AI合成/.test(String(s.declaration || ''))) throw new Error(`声明没选上，下拉显示「${s.declaration || '空'}」`);
}

/** 定时时间：YYYY-MM-DD HH:mm 或 auto（= 65 分钟后，取整到 5 分钟）。小红书规则：1 小时后 ~ 14 天内 */
function resolveSchedule(input: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (/^auto$/i.test(input)) {
    const d = new Date(now.getTime() + 65 * 60_000);
    d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
    return fmt(d);
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(input.trim());
  if (!m) throw new Error('定时时间要写成「YYYY-MM-DD HH:mm」，例如 2026-12-16 18:00；或写 auto');
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  if (Number.isNaN(+d)) throw new Error(`定时时间不合法：${input}`);
  if (d.getTime() < now.getTime() + 62 * 60_000) throw new Error(`定时时间 ${input} 太近：小红书要求至少 1 小时后`);
  if (d.getTime() > now.getTime() + 14 * 24 * 3600_000) throw new Error(`定时时间 ${input} 太远：小红书最多 14 天内`);
  return fmt(d);
}

async function setSchedule(tabId: number, when: string): Promise<void> {
  // 开关元素一直存在，不能拿它判断开关状态；以「时间框出现」为准
  if (!(await evalJson<Json>(tabId, EDITOR_STATE)).date) {
    const sw = `.post-time-switch-container .d-switch`;
    const pt = await scrollAndPoint(tabId, `document.querySelector(${JSON.stringify(sw)})`, '定时发布开关');
    await mouseClick(tabId, pt.x, pt.y);
  }
  const on = await waitFor<Json>(tabId, '定时时间框', EDITOR_STATE, (v) => Boolean(v.scheduleOn) && !!v.date, 10_000, 700);
  if (!on.date) throw new Error('拨了「定时发布」开关但没出现时间框（页面结构可能变了）');
  const input = `[...document.querySelectorAll('input')].find((i) => /^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$/.test(i.value) && i.getBoundingClientRect().width > 0)`;
  await typeIntoByExpr(tabId, input, when, '定时时间框');
  await pressKey(tabId, 'Enter', 'Enter', 13);
  await sleep(1200);
  const v = await evalJson<Json>(tabId, EDITOR_STATE);
  if (v.date !== when) throw new Error(`定时时间没填进去：页面显示「${v.date}」，应为「${when}」`);
  await clickLeaf(tabId, '设置封面', '（点一下页面别处，收起日期面板）');
}

type DraftInput = {
  video: string;
  desc: string;
  title?: string;
  task: string;
  timeout: number;
  cwd: string;
  aiTag: boolean;
  schedule?: string;
  dryRun?: boolean;
};

async function createDraft(input: DraftInput) {
  if (!input.desc.trim()) throw new Error('笔记正文不能为空');
  const file = path.resolve(input.cwd, input.video);
  if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`找不到视频文件：${file}`);
  if (!VIDEO_EXT.test(file)) throw new Error(`小红书只收视频文件（mp4 / mov 等）：${path.basename(file)}`);
  const schedule = input.schedule ? resolveSchedule(input.schedule) : undefined;
  const title = (input.title || input.desc.split('\n')[0].replace(/#.*$/, '').trim()).slice(0, 20); // 小红书标题上限 20 字
  if (!title) throw new Error('标题不能为空（默认取正文第一行）');

  await ensureBridge();
  const account = await readAccount(input.task);
  let tabId = tabIdOf(input.task);
  openPage(input.task, PUBLISH_URL);
  await sleep(1500);
  await keepRendering(tabId);
  const form = await waitFor<FormState>(tabId, '上传页上传框', FORM_STATE, (v) => v.file, 25_000, 1000);
  if (!form.file) throw new Error('上传页没有上传框');
  await sleep(1200);

  setTaskStatus(input.task, `上传 ${path.basename(file)}`);
  await setVideoFile(tabId, file);
  const up = await waitFor<Json>(tabId, '编辑页表单', EDITOR_STATE, (v) => Boolean(v.title) && Boolean(v.body) && Boolean(v.videoName), input.timeout * 1000, 2500);
  if (!up.title || !up.body) throw new Error('视频上传后没进入编辑页（页面结构可能变了）');
  // 等上传百分比消失
  await waitFor<Json>(tabId, '视频上传完成', EDITOR_STATE, (v) => !((v.uploadPct as string[] | undefined) || []).length, input.timeout * 1000, 3000).catch(() => {});
  await sleep(2500);

  const applied: Record<string, unknown> = {};
  // 引导浮层（PK 封面介绍等）会挡住下面的控件：见到「我知道了」就点掉
  for (let i = 0; i < 3; i++) {
    const st = await evalJson<Json>(tabId, EDITOR_STATE);
    if (!Number(st.tips)) break;
    await clickLeaf(tabId, '我知道了', '引导浮层的「我知道了」').catch(() => {});
    await sleep(800);
  }
  setTaskStatus(input.task, '填写标题和正文');
  await typeIntoByExpr(tabId, `document.querySelector('input[placeholder="填写标题会有更多赞哦"]')`, title, '标题');
  await typeIntoByExpr(tabId, `document.querySelector('.tiptap.ProseMirror[contenteditable=true]')`, input.desc, '正文');
  applied.title = title;

  if (input.aiTag) {
    await setAiDeclaration(tabId);
    applied.aiTag = '笔记含AI合成内容';
  }
  if (schedule) {
    await setSchedule(tabId, schedule);
    applied.schedule = schedule;
  }

  const base = {
    account: { name: account.name },
    video: { file, sizeMb: Number((statSync(file).size / 1048576).toFixed(1)) },
    title,
    descLength: input.desc.length,
    applied,
    manageUrl: MANAGE_URL,
    coverNote: '封面取视频第一帧：小红书的封面编辑器要在前台标签页里才加载，后台任务组里打不开，暂不支持自定义封面',
  };
  if (input.dryRun) {
    return { ...base, mode: 'dry-run', note: '试跑：表单都填好了（见 applied），没点任何保存/发布按钮' };
  }
  if (!schedule) {
    // 存草稿 = 「暂存离开」。成功信号：页面离开编辑态（出现上传入口）或提示保存成功
    setTaskStatus(input.task, '暂存草稿');
    await clickShadowButton(tabId, '暂存离开');
    const s = await waitFor<{ url: string; file: boolean; saved: boolean }>(
      tabId,
      '草稿保存',
      `JSON.stringify({ url: location.href, file: !!document.querySelector('input.upload-input[type=file]'), saved: /已保存|保存成功|已存入草稿|草稿箱/.test((document.body.innerText || '').slice(0, 800)) })`,
      (v) => v.file || v.saved,
      25_000,
      800,
    );
    setTaskStatus(input.task, '草稿已暂存，待你确认', 'awaiting-user');
    return { ...base, mode: 'draft', note: `已点「暂存离开」存为草稿（${s.saved ? '页面提示已保存' : '页面回到上传入口'}）。草稿在 creator.xiaohongshu.com → 草稿箱；发表请在那里点` };
  }
  // 定时发布：开关打开后底部按钮变成「定时发布」，点它 = 到点自动发。这是唯一会真发出去的分支
  setTaskStatus(input.task, `定时发布 ${schedule}`, 'awaiting-user');
  await clickShadowButton(tabId, '定时发布');
  const done = await waitFor<{ url: string; text: string }>(
    tabId,
    '定时发布提交',
    `JSON.stringify({ url: location.href, text: (document.body.innerText || '').slice(0, 800) })`,
    (v) => !v.url.includes('/publish/publish') || /发布成功|定时发布成功|已设置定时|已成功/.test(v.text),
    60_000,
    1500,
  );
  setTaskStatus(input.task, `已设置定时发布 ${schedule}`, 'awaiting-user');
  return { ...base, mode: 'schedule', note: `已提交定时发布，将于 ${schedule} 自动发出。要改时间去 creator.xiaohongshu.com → 笔记管理` };
}

/* ---------------- 站点注册 ---------------- */

const resultSchema = z.object({ ok: z.boolean(), content: z.string().optional() }).passthrough();
const taskParam = z.string().optional().describe('浏览器里的任务组名，默认 xiaohongshu-creator');

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'xiaohongshu-creator',
    url: BASE,
    description: '小红书创作服务平台：上传视频存草稿或定时发布，支持内容声明「笔记含AI合成内容」（用户 Chrome 登录态，后台标签页）',
    requiresLogin: false,
    isLogin: async () => {
      try {
        const status = await bridgeStatus();
        if (!status.running) return false;
        const tabId = tabIdOf(DEFAULT_TASK);
        const s = await evalJson<{ url: string }>(tabId, 'JSON.stringify({ url: location.href })');
        return s.url.includes('xiaohongshu.com');
      } catch (e) {
        const msg = String(e);
        if (msg.includes('没有小红书标签页')) return false;
        console.error('[xiaohongshu-creator] 登录态探针：' + msg.slice(0, 160));
        return false;
      }
    },
  });

  site.command('status', {
    description: '登录态 + 小红书昵称',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({ task: taskParam }),
    result: resultSchema,
    handler: async (params) => {
      try {
        await ensureBridge();
        const a = await readAccount(String(params.task || DEFAULT_TASK));
        return ok({ loggedIn: true, name: a.name, url: a.url });
      } catch (e) {
        return fail('status 失败：' + String(e).slice(0, 300));
      }
    },
  });

  site.command('draft', {
    description: '上传视频：标题/正文 + 内容声明「笔记含AI合成内容」→ 存草稿；给 --schedule 则定时发布',
    loginRequired: 'optional',
    scope: 'project',
    parameters: z.object({
      video: z.string().describe('视频文件路径（mp4 / mov 等）'),
      desc: z.string().describe('笔记正文，可换行；话题写成 #话题'),
      title: z.string().optional().describe('标题（≤20 字；默认取正文第一行）'),
      aiTag: z.boolean().optional().describe('选内容声明「笔记含AI合成内容」，默认 true'),
      schedule: z.string().optional().describe('定时发布：YYYY-MM-DD HH:mm 或 auto（一小时后）。不传 = 只存草稿。给了就会真的提交定时发布'),
      dryRun: z.boolean().optional().describe('试跑：把表单都填好但不点保存/发布，用于核对'),
      timeout: z.number().optional().describe('等视频上传处理的最长秒数，默认 300'),
      task: taskParam,
    }),
    result: resultSchema,
    examples: [
      { cmd: 'xbrowser xiaohongshu-creator draft --json --video /abs/a.mp4 --title "标题" --desc "正文 #少儿英语"', description: '带 AI 声明存一条草稿' },
      { cmd: 'xbrowser xiaohongshu-creator draft --json --video /abs/a.mp4 --desc "正文" --schedule "2026-12-16 18:00"', description: '定时到 2026-12-16 18:00 发布' },
      { cmd: 'xbrowser xiaohongshu-creator draft --json --video /abs/a.mp4 --desc "正文" --schedule auto --dryRun', description: '试跑：填好定时表单但不提交' },
    ],
    tips: ['不传 --schedule = 只存草稿（「暂存离开」），传了 = 真的提交定时发布', '小红书默认声明为空，AI 内容必须显式选「笔记含AI合成内容」', '定时规则：至少 1 小时后、最多 14 天内', '封面取视频第一帧（封面编辑器后台标签页里打不开）', '需要自己的 Chrome 已登录小红书创作服务平台'],
    handler: async (params, ctx) => {
      try {
        return ok(await createDraft({
          video: String(params.video || ''),
          desc: String(params.desc || ''),
          title: params.title ? String(params.title) : undefined,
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
