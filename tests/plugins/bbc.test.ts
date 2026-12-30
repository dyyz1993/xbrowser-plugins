import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import plugin from '../../plugins/bbc/index.js';

const mockSite = { command: vi.fn(), login: vi.fn(), logout: vi.fn() };
const mockXcli = { createSite: vi.fn(() => mockSite) };

function getHandler() {
  const call = mockSite.command.mock.calls.find((c: unknown[]) => c[0] === 'news');
  if (!call) throw new Error('news not registered');
  return call[1].handler;
}

describe('bbc plugin', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    plugin(mockXcli as any);
  });

  it('createSite 参数正确', () => {
    expect(mockXcli.createSite).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'bbc', requiresLogin: false }),
    );
  });

  it('注册 news 命令', () => {
    expect(mockSite.command.mock.calls.some((c: unknown[]) => c[0] === 'news')).toBe(true);
  });

  it('正常返回新闻列表', async () => {
    vi.stubEnv('NEWSAPI_KEY', 'test-key');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({
        status: 'ok',
        articles: [
          { title: 'Test Article', description: 'Desc', author: 'Author', publishedAt: '2026-01-01T00:00:00Z', url: 'https://example.com', source: { name: 'BBC News' } },
        ],
      }),
    });
    const h = getHandler();
    const r = await h({ limit: 20 }, {});
    expect(r.data).toMatchObject([{ rank: 1, title: 'Test Article' }]);
    expect(global.fetch).toHaveBeenCalledWith('https://newsapi.org/v2/top-headlines?sources=bbc-news',
      expect.objectContaining({ headers: { 'X-Api-Key': 'test-key' } }));
  });

  it('无 NEWSAPI_KEY 时不抛异常（返回 fail 结果）', async () => {
    const h = getHandler();
    vi.stubEnv('NEWSAPI_KEY', undefined);
    global.fetch = vi.fn();
    await expect(h({ limit: 20 }, {})).resolves.toMatchObject({ success: false });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('API 返回非 ok 时返回 fail', async () => {
    vi.stubEnv('NEWSAPI_KEY', 'test-key');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ status: 'error' }),
    });
    const h = getHandler();
    const r = await h({ limit: 20 }, {});
    expect(r.success).toBe(false);
  });

  it('distinguishes a structural change from no results and service errors', async () => {
    vi.stubEnv('NEWSAPI_KEY', 'local-test');
    const run = async (body: unknown) => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
      return getHandler()({}, {});
    };
    const mismatch = { success: false, data: { code: 'RESPONSE_SCHEMA_MISMATCH' } };
    expect(await run({ status: 'ok', entries: [] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', articles: [{}] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', articles: [] })).toMatchObject({ success: false, data: null });
    expect(await run({ status: 'error', errorMessages: ['try again'] })).toMatchObject({ success: false, data: null });
  });
});
