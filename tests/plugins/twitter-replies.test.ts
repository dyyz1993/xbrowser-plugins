import { describe, it, expect, vi, beforeEach } from 'vitest';
import plugin from '../../plugins/twitter/index.ts';

// 回归（dyyz1993/xbrowser#563）：`twitter replies` 靠 page.on('response') 截 TweetDetail 的
// 响应取数；桥会话（--bridge，用户自己的 Chrome）没有事件上行，page.on 是无害的 no-op，
// 于是命令静默返回「0 条回复」——而那条推文是有回复的。
// 这里的页面替身就是桥会话的形状：on 是 no-op，waitForResponse 抛未支持。

type Handler = (params: Record<string, unknown>, ctx: Record<string, unknown>) => Promise<Record<string, unknown>>;
const mockSite = { command: vi.fn(), login: vi.fn(), logout: vi.fn() };
const mockXCLI = { createSite: vi.fn(() => mockSite) };

function handlerOf(name: string): Handler {
  const call = mockSite.command.mock.calls.find((c: unknown[]) => c[0] === name)! as unknown[];
  return (call[1] as { handler: Handler }).handler;
}

type ResponseListener = (resp: { url: () => string; text: () => Promise<string> }) => Promise<void>;

/** 桥会话里的页面：evaluate 第一次是页内滚动，之后是读取（返回 dom） */
function bridgePage(dom: unknown) {
  let listener: ResponseListener | undefined;
  const page = {
    goto: vi.fn(async () => {}),
    waitForTimeout: vi.fn(async () => {}),
    on: vi.fn((_event: string, handler: ResponseListener) => { listener = handler; }),
    waitForResponse: vi.fn(async () => { throw new Error('[bridge-session] 未支持 waitForResponse（事件类）'); }),
    evaluate: vi.fn().mockResolvedValueOnce(undefined).mockResolvedValue(dom),
  };
  return {
    page,
    /** 模拟页面加载期间到达的一条 TweetDetail 响应 */
    async emitResponse(json: unknown): Promise<void> {
      if (!listener) throw new Error('命令没有注册 response 监听');
      await listener({ url: () => 'https://x.com/i/api/graphql/abc/TweetDetail?variables=%7B%7D', text: async () => JSON.stringify(json) });
    },
  };
}

const FOCAL = { id: '900', handle: 'author', name: 'Author', text: '主帖', time: '2026-12-07T00:00:00.000Z', likes: 3, replies: 2, retweets: 1, views: 120 };
const THREAD = {
  focal: FOCAL,
  replies: [
    { id: '111', handle: 'alice', name: 'Alice', text: '第一条回复', time: '2026-12-07T01:00:00.000Z', likes: 12, replies: 0, retweets: 1, views: 340 },
    { id: '222', handle: 'bob', name: 'Bob', text: '第二条回复', time: '2026-12-07T02:00:00.000Z', likes: 7, replies: 3, retweets: 0, views: 91 },
  ],
};

const tweetDetail = {
  data: {
    threaded_conversation_with_injections_v2: {
      instructions: [
        {
          entries: [
            { content: { itemContent: { tweet_results: { result: { rest_id: '900', legacy: { full_text: '主帖' } } } } } },
            {
              content: {
                itemContent: {
                  tweet_results: {
                    result: {
                      rest_id: '111',
                      legacy: { full_text: '来自接口的回复', user_id_str: '42', favorite_count: 5, reply_count: 0, retweet_count: 0, created_at: 'x', lang: 'zh' },
                      core: { user_results: { result: { legacy: { screen_name: 'carol' } } } },
                      views: { count: 500 },
                    },
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
};

describe('twitter replies（桥会话里不再静默返回 0 条）', () => {
  beforeEach(() => { vi.clearAllMocks(); plugin(mockXCLI as unknown as Parameters<typeof plugin>[0]); });

  it('截不到接口响应时按页面读取，带 handle 和浏览量', async () => {
    const { page } = bridgePage(THREAD);
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    expect(result.success).toBe(true);
    const data = result.data as Record<string, unknown>;
    expect(data.count).toBe(2);
    expect(data.source).toBe('dom');
    expect((data.replies as Array<Record<string, unknown>>)[0]).toMatchObject({ id: '111', handle: 'alice', text: '第一条回复', likes: 12, views: 340 });
  });

  it('详情页没渲染出来时不拿「0 条」冒充没有回复', async () => {
    const { page } = bridgePage(null);
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    expect(result.success).toBe(false);
    expect(String(result.message)).toContain('没读到');
  });

  it('页面加载了但确实没有读到回复：如实说明', async () => {
    const { page } = bridgePage({ focal: FOCAL, replies: [] });
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    expect(result.success).toBe(true);
    const data = result.data as Record<string, unknown>;
    expect(data.count).toBe(0);
    expect(String(data.note)).toContain('没有读到回复');
  });

  it('接口响应截得到时优先用接口：主帖不算回复，handle 从用户信息里取', async () => {
    const { page, emitResponse } = bridgePage(null);
    page.goto.mockImplementation(async () => { await emitResponse(tweetDetail); });
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    const data = result.data as Record<string, unknown>;
    expect(data.source).toBe('api');
    expect(data.count).toBe(1);
    expect((data.replies as Array<Record<string, unknown>>)[0]).toMatchObject({ id: '111', handle: 'carol', text: '来自接口的回复', views: 500 });
  });

  it('--limit 生效', async () => {
    const { page } = bridgePage(THREAD);
    const result = await handlerOf('replies')({ id: '900', limit: 1 }, { page, sessionId: 's1' });
    expect((result.data as Record<string, unknown>).count).toBe(1);
  });

  it('主帖标的回复数比读到的多时，提示其余的折叠在「显示更多回复」里', async () => {
    const { page } = bridgePage({ focal: { ...FOCAL, replies: 14 }, replies: THREAD.replies });
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    const tips = (result.tips as Array<unknown>).map((t) => (typeof t === 'string' ? t : String((t as { message?: string }).message)));
    expect(tips.some((t) => t.includes('共 14 条回复') && t.includes('显示更多回复'))).toBe(true);
  });

  it('全部读到时不提折叠', async () => {
    const { page } = bridgePage(THREAD);
    const result = await handlerOf('replies')({ id: '900', limit: 5 }, { page, sessionId: 's1' });
    const tips = (result.tips as Array<unknown>).map((t) => (typeof t === 'string' ? t : String((t as { message?: string }).message)));
    expect(tips.some((t) => t.includes('显示更多回复'))).toBe(false);
  });
});

describe('twitter timeline 的页面兜底', () => {
  beforeEach(() => { vi.clearAllMocks(); plugin(mockXCLI as unknown as Parameters<typeof plugin>[0]); });

  it('按页面读取时同样带 handle 和浏览量', async () => {
    const rows = [
      { id: '1', handle: 'alice', name: 'Alice', text: '一条推文', time: '2026-12-07T00:00:00.000Z', likes: 9, replies: 1, retweets: 2, views: 77 },
    ];
    const { page } = bridgePage(rows);
    const result = await handlerOf('timeline')({ username: 'alice', limit: 3 }, { page, sessionId: 's1' });
    const data = result.data as Record<string, unknown>;
    expect(String(data.source)).toContain('dom');
    expect((data.tweets as Array<Record<string, unknown>>)[0]).toMatchObject({ handle: 'alice', views: 77, likes: 9 });
  });
});
