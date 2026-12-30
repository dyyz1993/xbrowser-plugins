import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import plugin from '../../plugins/jira/index.ts';

const mockSite = { command: vi.fn(), login: vi.fn(), logout: vi.fn() };
const mockXCLI = { createSite: vi.fn(() => mockSite) };
const originalFetch = globalThis.fetch;

function handlerOf(name: string): (params: unknown, ctx?: unknown) => Promise<Record<string, unknown>> {
  const call = mockSite.command.mock.calls.find((item: unknown[]) => item[0] === name);
  if (!call) throw new Error(`command ${name} missing`);
  return call[1].handler;
}

describe('jira plugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('ATLASSIAN_DOMAIN', undefined);
    vi.stubEnv('ATLASSIAN_AUTHORIZATION', undefined);
    plugin(mockXCLI as never);
  });
  afterEach(() => { globalThis.fetch = originalFetch; vi.unstubAllEnvs(); });

  it('registers issues and issue commands', () => {
    expect(mockXCLI.createSite).toHaveBeenCalledWith(expect.objectContaining({ name: 'jira' }));
    expect(mockSite.command.mock.calls.map((item: unknown[]) => item[0])).toEqual(['issues', 'issue']);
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
    const result = await handlerOf('issues')({}, {});
    expect(result.success).toBe(false);
    expect(result.message).toContain('Authorization');
  });

  it('searches issues with JQL', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({
        issues: [{ key: 'PROJ-1', fields: {
          summary: 'Fix bug', status: { name: 'Open' },
          assignee: { displayName: 'Alice' }, priority: { name: 'High' },
          issuetype: { name: 'Bug' },
        } }],
      }),
    })) as unknown as typeof fetch;
    const result = await handlerOf('issues')({ jql: 'project=PROJ', limit: 5 }, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    expect(result.success).toBe(true);
    expect(result.data).toEqual([{
      key: 'PROJ-1', summary: 'Fix bug', status: 'Open',
      assignee: 'Alice', priority: 'High', type: 'Bug',
      url: 'https://team.atlassian.net/browse/PROJ-1', rank: 1,
    }]);
  });

  it('gets single issue details', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({
        key: 'PROJ-1', fields: {
          summary: 'Fix bug', status: { name: 'Open' },
          assignee: { displayName: 'Alice' }, reporter: { displayName: 'Bob' },
          priority: { name: 'High' }, issuetype: { name: 'Bug' },
          labels: ['urgent'], description: { text: 'Details here' },
        },
      }),
    })) as unknown as typeof fetch;
    const result = await handlerOf('issue')({ key: 'PROJ-1' }, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ key: 'PROJ-1', summary: 'Fix bug', status: 'Open', assignee: 'Alice', labels: ['urgent'] });
  });

  it.each([undefined, 'xxx.atlassian.net', 'team.atlassian.net/other', 'https://team.atlassian.net', 'invalid.local'])(
    'does not send credentials to a missing or invalid tenant (%s)', async domain => {
      globalThis.fetch = vi.fn();
      vi.stubEnv('ATLASSIAN_DOMAIN', 'other.atlassian.net');
      const result = await handlerOf('issues')({}, { domain, cdpEndpoint: 'http://localhost:9222', authorization: 'Bearer test' });
      expect(result.success).toBe(false);
      expect(result.message).toContain('ATLASSIAN_DOMAIN');
      expect(globalThis.fetch).not.toHaveBeenCalled();
    },
  );

  it('uses only paired local credentials for the CLI', async () => {
    vi.stubEnv('ATLASSIAN_DOMAIN', 'team.atlassian.net');
    vi.stubEnv('ATLASSIAN_AUTHORIZATION', 'Bearer test');
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    await handlerOf('issues')({}, { domain: 'other.atlassian.net' });
    expect(globalThis.fetch).not.toHaveBeenCalled();
    await handlerOf('issues')({}, {});
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('https://team.atlassian.net/rest/api/3/search/jql?'),
      expect.objectContaining({ headers: { Authorization: 'Bearer test' } }));
  });

  it('distinguishes a structural change from no results and service errors', async () => {
    const run = async (body: unknown) => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
      return handlerOf('issues')({}, { authorization: 'Bearer test', domain: 'team.atlassian.net' });
    };
    const mismatch = { success: false, data: { code: 'RESPONSE_SCHEMA_MISMATCH' } };
    expect(await run({ status: 'ok', entries: [] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', issues: [{}] })).toMatchObject(mismatch);
    expect(await run({ status: 'ok', issues: [] })).toMatchObject({ success: false, data: null });
    expect(await run({ status: 'error', errorMessages: ['try again'] })).toMatchObject({ success: false, data: null });
  });
});
