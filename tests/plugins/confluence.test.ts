import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import plugin from '../../plugins/confluence/index.ts';

const mockSite = { command: vi.fn(), login: vi.fn(), logout: vi.fn() };
const mockXCLI = { createSite: vi.fn(() => mockSite) };
const originalFetch = globalThis.fetch;

function handlerOf(name: string): (params: unknown, ctx?: unknown) => Promise<Record<string, unknown>> {
  const call = mockSite.command.mock.calls.find((item: unknown[]) => item[0] === name);
  if (!call) throw new Error(`command ${name} missing`);
  return call[1].handler;
}

describe('confluence plugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('ATLASSIAN_DOMAIN', undefined);
    vi.stubEnv('ATLASSIAN_AUTHORIZATION', undefined);
    plugin(mockXCLI as never);
  });
  afterEach(() => { globalThis.fetch = originalFetch; vi.unstubAllEnvs(); });

  it('registers pages and search commands', () => {
    expect(mockXCLI.createSite).toHaveBeenCalledWith(expect.objectContaining({ name: 'confluence' }));
    expect(mockSite.command.mock.calls.map((item: unknown[]) => item[0])).toEqual(['pages', 'search']);
  });

  it('uses the same credential check in the CLI login guard and the handler', async () => {
    const site = mockXCLI.createSite.mock.calls[0] as unknown as [{ isLogin: (ctx: object) => Promise<boolean> }];
    expect(await site[0].isLogin({})).toBe(false);
    vi.stubEnv('ATLASSIAN_DOMAIN', 'team.atlassian.net');
    expect(await site[0].isLogin({})).toBe(false);
    vi.stubEnv('ATLASSIAN_AUTHORIZATION', 'Bearer test');
    expect(await site[0].isLogin({})).toBe(true);
    expect(await site[0].isLogin({ domain: 'other.atlassian.net' })).toBe(false);
  });

  it('fails without authorization header', async () => {
    const result = await handlerOf('pages')({}, {});
    expect(result.success).toBe(false);
    expect(result.message).toContain('Authorization');
  });

  it('lists pages with auth header', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({ results: [{ id: '123', title: 'Doc', space: { key: 'DEV' } }] }),
    })) as unknown as typeof fetch;
    const result = await handlerOf('pages')({ space: 'DEV', limit: 5 }, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    expect(result.success).toBe(true);
    expect(result.data).toEqual([{ id: '123', title: 'Doc', space: 'DEV', url: 'https://team.atlassian.net/wiki/pages/viewpage.action?pageId=123', rank: 1 }]);
  });

  it('searches content', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({ results: [{ id: '456', title: 'Found', type: 'page', excerpt: 'matching content', _links: { webui: '/pages/viewpage.action?pageId=456' } }] }),
    })) as unknown as typeof fetch;
    const result = await handlerOf('search')({ query: 'test', limit: 5 }, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    expect(result.success).toBe(true);
    expect(result.data).toEqual([{ id: '456', title: 'Found', type: 'page', url: 'https://team.atlassian.net/wiki/pages/viewpage.action?pageId=456', excerpt: 'matching content', rank: 1 }]);
  });

  it.each([undefined, 'xxx.atlassian.net', 'team.atlassian.net/other', 'https://team.atlassian.net', 'invalid.local'])(
    'does not send credentials to a missing or invalid tenant (%s)', async domain => {
      globalThis.fetch = vi.fn();
      vi.stubEnv('ATLASSIAN_DOMAIN', 'other.atlassian.net');
      const result = await handlerOf('pages')({}, { domain, cdpEndpoint: 'http://localhost:9222', authorization: 'Bearer test' });
      expect(result.success).toBe(false);
      expect(result.message).toContain('ATLASSIAN_DOMAIN');
      expect(globalThis.fetch).not.toHaveBeenCalled();
    },
  );

  it('uses only paired local credentials for the CLI', async () => {
    vi.stubEnv('ATLASSIAN_DOMAIN', 'team.atlassian.net');
    vi.stubEnv('ATLASSIAN_AUTHORIZATION', 'Bearer test');
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    await handlerOf('pages')({}, { domain: 'other.atlassian.net' });
    expect(globalThis.fetch).not.toHaveBeenCalled();
    await handlerOf('pages')({}, {});
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('https://team.atlassian.net/wiki/rest/api/content/search?'),
      expect.objectContaining({ headers: { Authorization: 'Bearer test' } }));
  });

  it('distinguishes a structural change from no results and service errors', async () => {
    const run = async (body: unknown) => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
      return handlerOf('pages')({}, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    };
    const mismatch = { success: false, data: { code: 'RESPONSE_SCHEMA_MISMATCH' } };
    expect(await run({ status: 'ok', entries: [] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', results: [{}] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', results: [] })).toMatchObject({ success: false, data: null });
    expect(await run({ status: 'error', errorMessages: ['try again'] })).toMatchObject({ success: false, data: null });
  });
});
