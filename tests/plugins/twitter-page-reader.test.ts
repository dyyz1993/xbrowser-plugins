import { describe, it, expect } from 'vitest';
import domino from '@mixmark-io/domino';
import { readTweetsInPage } from '../../plugins/twitter/index.ts';

// 页内读取函数是原样发到页面上执行的（page.evaluate(readTweetsInPage, …)），所以这里
// 也把它的源码交给一个真 DOM（domino）跑，document / location 由参数注入。
// 推文详情页的主帖有两种渲染形态，两种都实测过，这里各钉一条。

type Arg = { limit?: number; thread?: boolean };

function runInPage(html: string, pathname: string, arg: Arg): unknown {
  const window = domino.createWindow(html, `https://x.com${pathname}`);
  const run = new Function('document', 'location', 'arg', `return (${readTweetsInPage.toString()})(arg);`) as
    (document: Document, location: Location, arg: Arg) => unknown;
  return run(window.document as unknown as Document, window.location as unknown as Location, arg);
}

/** 带时间链接的一条（回复，或第二种形态的主帖） */
const linked = (handle: string, id: string, text: string, views = '406968'): string => `
  <article data-testid="tweet">
    <a href="/${handle}/status/${id}"><time datetime="2026-12-07T01:00:00.000Z"></time></a>
    <div data-testid="User-Name">${handle.toUpperCase()}
@${handle}</div>
    <div data-testid="tweetText">${text}</div>
    <div data-testid="reply" aria-label="3 回复。回复"></div>
    <div data-testid="like" aria-label="1,240 喜欢次数。喜欢">1,240</div>
    <a href="/${handle}/status/${id}/analytics" aria-label="${views} 次查看。查看帖子分析">40万</a>
  </article>`;

/** 第一种形态的主帖：tabindex="-1"，时间不在链接里 */
const focalWithoutLink = `
  <article data-testid="tweet" tabindex="-1">
    <time datetime="2026-12-07T00:00:00.000Z"></time>
    <div data-testid="User-Name">Author
@author</div>
    <div data-testid="tweetText">主帖</div>
    <div data-testid="reply" aria-label="14 回复。回复"></div>
    <a href="/author/status/900/analytics" aria-label="514453 次查看。查看帖子分析">51万</a>
  </article>`;

const REPLIES = linked('alice', '111', '第一条回复') + linked('bob', '222', '第二条回复', '91');

describe('readTweetsInPage（页内读取）', () => {
  it('主帖带 tabindex="-1"、时间不在链接里：认主帖，其后带链接的都是回复', () => {
    const thread = runInPage(focalWithoutLink + REPLIES, '/author/status/900', { thread: true }) as {
      focal: Record<string, unknown>;
      replies: Array<Record<string, unknown>>;
    };
    expect(thread.focal).toMatchObject({ handle: 'author', id: '900', text: '主帖', replies: 14, views: 514453 });
    expect(thread.replies).toHaveLength(2);
    expect(thread.replies[0]).toMatchObject({ handle: 'alice', id: '111', text: '第一条回复', likes: 1240, views: 406968 });
    expect(thread.replies[1]).toMatchObject({ handle: 'bob', views: 91 });
  });

  it('主帖时间带链接、没有 tabindex：按「自身链接的 id 与地址栏一致」认主帖', () => {
    const thread = runInPage(linked('author', '900', '主帖', '514453') + REPLIES, '/author/status/900', { thread: true }) as {
      focal: Record<string, unknown>;
      replies: Array<Record<string, unknown>>;
    };
    expect(thread.focal).toMatchObject({ handle: 'author', id: '900', views: 514453 });
    expect(thread.replies.map((r) => r.id)).toEqual(['111', '222']);
  });

  it('页面上没有主帖（没渲染出来，或推文不存在）返回 null', () => {
    expect(runInPage('', '/author/status/900', { thread: true })).toBeNull();
    expect(runInPage(REPLIES, '/author/status/900', { thread: true })).toBeNull();
  });

  it('时间线模式读前 limit 条，带 handle 和浏览量', () => {
    const rows = runInPage(linked('alice', '1', '一') + linked('bob', '2', '二', '12') + linked('carol', '3', '三'), '/alice', { limit: 2 }) as Array<Record<string, unknown>>;
    expect(rows.map((r) => r.handle)).toEqual(['alice', 'bob']);
    expect(rows[1]).toMatchObject({ views: 12 });
  });

  it('浏览量链接没有 aria-label 时按文字里的「万」换算', () => {
    const html = `
      <article data-testid="tweet">
        <a href="/alice/status/1"><time datetime="2026-12-07T01:00:00.000Z"></time></a>
        <a href="/alice/status/1/analytics">5.4万</a>
      </article>`;
    const rows = runInPage(html, '/alice', {}) as Array<Record<string, unknown>>;
    expect(rows[0].views).toBe(54000);
  });
});
