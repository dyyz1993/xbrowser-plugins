import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import setup from '../../plugins/marketplace/index.ts';

const registry = 'https://xbrowser.dev';
type Result = { success: boolean; data?: unknown; message?: string };
type Handler = (params: Record<string, string>, ctx: unknown) => Promise<Result>;
const commands = new Map<string, Handler>();
const credential = { baseUrl: registry, token: 'local-token' };
const storage = {
  get: vi.fn(async () => credential),
  set: vi.fn(async () => undefined),
};
const headers = { 'Content-Type': 'application/json' };
const mockedFetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(
  JSON.stringify({ success: true, data: { slug: 'hello', version: '1.0.0', status: 'pending' } }),
  { status: 201, headers },
));
let cwd: string;
const invoke = (name: string, params: Record<string, string>) =>
  commands.get(name)!(params, { cwd, storage });

function makePackage(inline = true) {
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({
    name: 'hello', version: '1.0.0', description: 'Hello World',
    xbrowser: {
      commands: ['hello'], slug: 'hello',
      commandsDocs: inline ? [{ name: 'hello', description: 'Run hello' }] : undefined,
    },
  }));
  writeFileSync(join(cwd, 'index.ts'), 'throw new Error("do not import")');
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('XBROWSER_MARKETPLACE_TOKEN', '');
  vi.stubEnv('XBROWSER_MARKETPLACE_URL', '');
  vi.stubEnv('XBROWSER_MARKETPLACE_PASSWORD', '');
  cwd = mkdtempSync(join(tmpdir(), 'xbrowser plugin '));
  setup({ createSite: () => ({ command: (name: string, spec: { handler: Handler }) => {
    commands.set(name, spec.handler);
  } }) } as never);
  vi.stubGlobal('fetch', mockedFetch);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(cwd, { recursive: true, force: true });
});

describe('publishing to the marketplace', () => {
  it('uses the password login route and only saves the returned token', async () => {
    vi.stubEnv('XBROWSER_MARKETPLACE_PASSWORD', 'sample-password');
    mockedFetch.mockResolvedValueOnce(Response.json({
      success: true, data: { token: 'saved-token', profile: { username: 'alice' } },
    }));
    const result = await invoke('login', { email: 'alice@example.com' });
    expect(result).toMatchObject({ success: true, data: { loggedIn: true, username: 'alice' } });
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(mockedFetch.mock.calls[0][0]).toBe(registry + '/api/auth/login');
    expect(JSON.parse(String(mockedFetch.mock.calls[0][1].body))).toEqual({
      email: 'alice@example.com', password: 'sample-password',
    });
    expect(storage.set).toHaveBeenCalledWith('marketplace_token', {
      token: 'saved-token', baseUrl: registry, savedAt: expect.any(Number),
    });
    expect(JSON.stringify(result)).not.toContain('sample-password');
  });

  it('never sends existing login data to an unrelated registry', async () => {
    vi.stubEnv('XBROWSER_MARKETPLACE_TOKEN', 'ci-token');
    vi.stubEnv('XBROWSER_MARKETPLACE_PASSWORD', 'private');
    const other = 'https://another.invalid';
    expect((await invoke('login', { email: 'alice@example.com', registry: other })).success).toBe(false);
    expect((await invoke('publish', { directory: '.', registry: other })).success).toBe(false);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it('packages inline command docs without executing source or assigning a license', async () => {
    makePackage();
    for (const file of ['.env', '.env.dev', '.npmrc', 'creds.key', 'test.pem', 'old.tgz']) {
      writeFileSync(join(cwd, file), 'local only');
    }
    const result = await invoke('publish', { directory: '.', changelog: 'First release' });
    expect(result).toMatchObject({ success: true, data: { status: 'pending' } });
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    const [url, req] = mockedFetch.mock.calls[0];
    expect(url).toBe(registry + '/api/plugins/publish');
    expect(req.headers).toEqual({ Authorization: 'Bearer local-token' });
    const form = req.body as FormData;
    const metadata = JSON.parse(await (form.get('metadata') as Blob).text());
    expect(metadata).toMatchObject({ slug: 'hello', storageType: 'r2', changelog: 'First release' });
    expect(metadata).not.toHaveProperty('license');
    expect(metadata).not.toHaveProperty('skipDocsValidation');
    const bytes = Buffer.from(await (form.get('files') as Blob).arrayBuffer());
    expect(form.get('checksum')).toBe('sha256-' + createHash('sha256').update(bytes).digest('hex'));
    const filenames = execFileSync('tar', ['-tzf', '-'], { input: bytes }).toString();
    expect(filenames).toContain('index.ts');
    expect(filenames).not.toMatch(/\.env|\.npmrc|creds\.key|test\.pem|old\.tgz/);
  });

  it('requires matching documentation and accepts a separate command file', async () => {
    makePackage(false);
    const result = await invoke('publish', { directory: '.' });
    expect(result.success).toBe(false);
    expect(result.message).toContain('xbrowser.commandsDocs');
    expect(mockedFetch).not.toHaveBeenCalled();
    writeFileSync(join(cwd, 'xbrowser-commands.json'), JSON.stringify([
      { name: 'hello', description: 'Run hello' },
    ]));
    expect((await invoke('publish', { directory: '.' })).success).toBe(true);
  });

  it('reports malformed JSON without uploading the package', async () => {
    makePackage();
    writeFileSync(join(cwd, 'xbrowser-commands.json'), '{');
    expect((await invoke('publish', { directory: '.' })).success).toBe(false);
    expect(mockedFetch).not.toHaveBeenCalled();
  });
});
