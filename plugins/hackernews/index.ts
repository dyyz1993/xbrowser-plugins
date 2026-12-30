// Adapted from OpenCLI for the XBrowser plugin runtime. See NOTICE and LICENSE.
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { ok, fail } from '@dyyz1993/xcli-core';
import type { JsonObject } from '@xbrowser/plugin-kit/json-types';
import { fetchJson } from '@xbrowser/plugin-kit/api-fetch';

const storyIds = z.array(z.number().int().positive());
const liveStory = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  score: z.number().nullish(),
  by: z.string().nullish(),
  descendants: z.number().nullish(),
  url: z.string().nullish(),
});

const algoliaResponse = z.object({
  hits: z.array(z.object({
    objectID: z.union([z.string().min(1), z.number().int()]),
    title: z.string().nullish(),
    story_title: z.string().nullish(),
    author: z.string().nullish(),
    points: z.number().nullish(),
    num_comments: z.number().nullish(),
    url: z.string().nullish(),
    story_url: z.string().nullish(),
  })),
});

function serviceError(body: unknown) {
  return body !== null && typeof body === 'object' && (
    'error' in body || 'errors' in body || ('message' in body && !('hits' in body))
  );
}

function unexpected(field: string) {
  return { ...fail(`Unexpected Hacker News ${field} format`), data: { code: 'RESPONSE_SCHEMA_MISMATCH' } };
}

// fetchJson can include the full query URL in its exception. Only expose the status.
function requestFailed(error: unknown) {
  const status = error instanceof Error && error.message.match(/^HTTP \d{3}\b/)?.[0];
  return fail(status ? `Hacker News fetch failed (${status})` : 'Hacker News fetch failed');
}

async function stories(feed: string, limit: number) {
  if (limit < 1) return ok([]);
  let body: unknown;
  try {
    body = await fetchJson(`https://hacker-news.firebaseio.com/v0/${feed}stories.json`);
  } catch (error) {
    return requestFailed(error);
  }
  if (serviceError(body)) return fail('Hacker News rejected the feed request');
  const ids = storyIds.safeParse(body);
  if (!ids.success) return unexpected('story list');

  // Fetch a few extras because Firebase can drop a story between the two requests.
  let items: unknown[];
  try {
    items = await Promise.all(ids.data.slice(0, Math.min(limit + 10, 50))
      .map(id => fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)));
  } catch (error) {
    return requestFailed(error);
  }
  const results = [];
  for (const item of items) {
    if (serviceError(item)) return fail('Hacker News rejected the item request');
    if (item === null) continue;
    if (typeof item === 'object' && 'deleted' in item && item.deleted === true) continue;
    if (typeof item === 'object' && 'dead' in item && item.dead === true) continue;
    const parsed = liveStory.safeParse(item);
    if (!parsed.success) return unexpected('story');
    const story = parsed.data;
    const discussion = `https://news.ycombinator.com/item?id=${story.id}`;
    results.push({
      rank: results.length + 1,
      id: story.id,
      title: story.title,
      score: story.score ?? 0,
      author: story.by ?? '',
      comments: story.descendants ?? 0,
      url: feed === 'ask' ? discussion : story.url || discussion,
    });
    if (results.length >= limit) break;
  }
  return ok(results);
}

const storiesResult = z.array(z.object({
  rank: z.number(),
  id: z.number(),
  title: z.string(),
  score: z.number(),
  author: z.string(),
  comments: z.number(),
  url: z.string(),
}));

const readResult = z.object({
  id: z.number(),
  title: z.string(),
  text: z.string(),
  score: z.number(),
  author: z.string(),
  comments: z.number(),
  url: z.string(),
  type: z.string(),
});

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'hackernews',
    url: 'https://news.ycombinator.com',
    description: 'Hacker News stories, comments, and user info',
    requiresLogin: false,
  });
  site.command('top', {
    description: 'Hacker News top stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('top', p.limit ?? 20),
  });
  site.command('new', {
    description: 'Hacker News new stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('new', p.limit ?? 20),
  });
  site.command('best', {
    description: 'Hacker News best stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('best', p.limit ?? 20),
  });
  site.command('ask', {
    description: 'Hacker News Ask HN stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('ask', p.limit ?? 20),
  });
  site.command('show', {
    description: 'Hacker News Show HN stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('show', p.limit ?? 20),
  });
  site.command('jobs', {
    description: 'Hacker News job stories',
    result: storiesResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Number of stories')
    }),
    handler: async (p, _ctx) => stories('job', p.limit ?? 20),
  });
  site.command('search', {
    description: 'Search Hacker News stories by keyword (via Algolia)',
    // Algolia returns string object IDs, unlike the numeric Firebase ID.
    result: z.array(storiesResult.element.extend({ id: z.string() })),
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      query: z.string().describe('Search keyword'),
      limit: z.coerce.number().optional().default(20).describe('Number of results')
    }),
    handler: async (p, _ctx) => {
      const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(p.query)}&hitsPerPage=${p.limit || 20}`;
            let body: unknown;
      try {
        body = await fetchJson(url);
      } catch (error) {
        return requestFailed(error);
      }
      if (serviceError(body)) return fail('Hacker News rejected the search request');
      const response = algoliaResponse.safeParse(body);
      if (!response.success) return unexpected('search results');
      return ok(response.data.hits.map((hit, i) => ({
        rank: i + 1,
        id: String(hit.objectID),
        title: hit.title ?? hit.story_title ?? '',
        score: hit.points ?? 0,
        author: hit.author ?? '',
        comments: hit.num_comments ?? 0,
        url: hit.url || hit.story_url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      })));
    },
  });
  site.command('read', {
    description: 'Read a Hacker News story/item by ID',
    result: readResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      id: z.coerce.number().describe('Item ID')
    }),
    handler: async (p, _ctx) => {
      const item = await fetchJson(`https://hacker-news.firebaseio.com/v0/item/${p.id}.json`) as JsonObject;
            if (!item) return fail(`Item ${p.id} not found`);
            return ok({
              id: item.id,
              title: item.title,
              text: item.text || '(no text)',
              score: item.score,
              author: item.by,
              comments: item.descendants ?? 0,
              url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
              type: item.type,
            });
    },
  });
}
