import { describe, it, expect, vi, beforeEach } from 'vitest';

import plugin from '../../plugins/image/index.ts';

const mockSite = { command: vi.fn(), login: vi.fn(), logout: vi.fn() };
const mockXCLI = { createSite: vi.fn(() => mockSite) };

describe('image plugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    plugin(mockXCLI as unknown as Parameters<typeof plugin>[0]);
  });

  it('should create site with name image', () => {
    expect(mockXCLI.createSite).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'image' })
    );
  });

  it('should register 1 command', () => {
    expect(mockSite.command).toHaveBeenCalledTimes(1);
  });

  it('should register image command', () => {
    const names = mockSite.command.mock.calls.map((c: unknown[]) => c[0] as string);
    expect(names).toEqual(['image']);
  });

  it('image command should have description, scope, parameters, and handler', () => {
    const config = mockSite.command.mock.calls[0][1] as Record<string, unknown>;
    expect(config).toHaveProperty('description');
    expect(config).toHaveProperty('scope');
    expect(config).toHaveProperty('parameters');
    expect(config).toHaveProperty('handler');
    expect(typeof config.handler).toBe('function');
  });

  it('opens and closes only the child tab supplied by the session', async () => {
    const info = mockSite.command.mock.calls[0][1];
    const page = { close: vi.fn().mockResolvedValue(undefined) };
    const session = { newPage: vi.fn().mockResolvedValue(page), close: vi.fn() };
    const handler = vi.fn().mockResolvedValue({ data: { results: [] } });
    const site = { getCommand: vi.fn(() => ({ handler })) };
    mockXCLI.createSite.mockReturnValueOnce({ ...mockSite, ...site });
    await info.handler(info.parameters.parse({ query: 'demo', engine: 'bing-images' }), {
      page: { context: () => session },
    });
    expect(handler).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ page }));
    expect(page.close).toHaveBeenCalledOnce();
    expect(session.close).not.toHaveBeenCalled();
  });

  it('should not register login hook', () => {
    expect(mockSite.login).not.toHaveBeenCalled();
  });

  it('should not register logout hook', () => {
    expect(mockSite.logout).not.toHaveBeenCalled();
  });
});
