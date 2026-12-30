// Adapted from OpenCLI for the XBrowser plugin runtime. See NOTICE and LICENSE.
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { ok, fail } from '@dyyz1993/xcli-core';
import type { JsonObject } from '@xbrowser/plugin-kit/json-types';
import { fetchJson } from '@xbrowser/plugin-kit/api-fetch';

const listResponse = z.array(z.object({
  title: z.string(),
  url: z.string(),
  description: z.string().nullish(),
  author: z.string().nullish(),
  publishedAt: z.string().nullish(),
  source: z.object({ name: z.string().nullish() }).nullish(),
}));

const newsResult = z.array(z.object({
  rank: z.number(),
  title: z.string(),
  description: z.string(),
  author: z.string(),
  publishedAt: z.string(),
  url: z.string(),
  source: z.string(),
}));

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'bbc',
    url: 'https://www.bbc.com',
    description: 'BBC News top stories and topic coverage',
    requiresLogin: false,
  });
  site.command('news', {
    description: 'Get BBC News headlines',
    result: newsResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      limit: z.coerce.number().optional().default(20).describe('Max results')
    }),
    handler: async (p, _ctx) => {
      const key = process.env.NEWSAPI_KEY?.trim();
      if (!key) return fail('Set NEWSAPI_KEY to read BBC headlines through NewsAPI.');
      // Keep credentials out of URLs, including the HTTP error text from fetchJson.
      const url = 'https://newsapi.org/v2/top-headlines?sources=bbc-news';
      const data = await fetchJson(url, { headers: { 'X-Api-Key': key } }) as JsonObject;
      if (data?.status !== 'ok') return fail('Failed to fetch BBC news. Set NEWSAPI_KEY env var.');
      const articles = listResponse.safeParse(data.articles);
      if (!articles.success) return {
        ...fail('Unexpected NewsAPI article format'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' },
      };
      const results = articles.data.slice(0, p.limit || 20).map((a, i) => ({
        rank: i + 1,
        title: a.title ?? '',
        description: a.description ?? '',
        author: a.author ?? '',
        publishedAt: a.publishedAt?.slice(0, 10) ?? '',
        url: a.url ?? '',
        source: a.source?.name ?? 'BBC News',
      }));
      if (results.length === 0) return fail('No news articles found');
      return ok(results);
    },
  });
}
