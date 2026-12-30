// Adapted from OpenCLI for the XBrowser plugin runtime. See NOTICE and LICENSE.
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { ok, fail } from '@dyyz1993/xcli-core';
import type { JsonObject } from '@xbrowser/plugin-kit/json-types';
import { fetchJson } from '@xbrowser/plugin-kit/api-fetch';

const searchResponse = z.object({
  query: z.object({
    search: z.array(z.object({
      title: z.string().min(1),
      pageid: z.number(),
      snippet: z.string().optional(),
      wordcount: z.number().optional(),
    })),
  }),
});

const searchResult = z.array(z.object({
  rank: z.number(),
  title: z.string(),
  snippet: z.string(),
  pageId: z.number(),
  wordCount: z.number(),
  url: z.string(),
}));

const summaryResult = z.object({
  title: z.string(),
  extract: z.string(),
  description: z.string(),
  thumbnail: z.string(),
  pageId: z.number(),
  url: z.string(),
});

const pageResult = z.object({
  title: z.string(),
  text: z.string(),
  pageId: z.number(),
  url: z.string(),
});

const trendingResult = z.array(z.object({
  rank: z.number(),
  title: z.string(),
  views: z.number(),
  url: z.string(),
}));

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'wikipedia',
    url: 'https://en.wikipedia.org',
    description: 'Wikipedia page search and summaries',
    requiresLogin: false,
  });
  site.command('search', {
    description: 'Search Wikipedia articles',
    result: searchResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      query: z.string().describe('Search query'),
      limit: z.coerce.number().optional().default(20).describe('Max results')
    }),
    handler: async (p, _ctx) => {
      const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(p.query)}&format=json&srlimit=${p.limit || 20}`;
      let body: unknown;
      try {
        body = await fetchJson(url);
      } catch (error) {
        // Never echo the query string in an error recorded by another tool.
        const status = error instanceof Error && error.message.match(/^HTTP \d{3}\b/)?.[0];
        return fail(status ? `Wikipedia fetch failed (${status})` : 'Wikipedia fetch failed');
      }
      if (body && typeof body === 'object' && ('error' in body || 'errors' in body)) {
        return fail('Wikipedia rejected the search request');
      }
      const response = searchResponse.safeParse(body);
      if (!response.success) return {
        ...fail('Unexpected Wikipedia search response'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' },
      };
      const hits = response.data.query.search;
      if (hits.length === 0) return fail('No Wikipedia articles matched this query');
      return ok(hits.map((row, i) => ({
        rank: i + 1,
        title: row.title,
        snippet: row.snippet?.replace(/<[^>]+>/g, '') ?? '',
        pageId: row.pageid,
        wordCount: row.wordcount ?? 0,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(row.title.replace(/ /g, '_'))}`,
      })));
    },
  });
  site.command('summary', {
    description: 'Get Wikipedia article summary',
    result: summaryResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      title: z.string().describe('Page title')
    }),
    handler: async (p, _ctx) => {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.title)}`;
            const data = await fetchJson(url) as JsonObject;
            if (data.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') return fail(`Page "${p.title}" not found`);
            return ok({
              title: data.title ?? p.title,
              extract: data.extract ?? '',
              description: (data.description as string | undefined) ?? '',
              thumbnail: ((data.thumbnail as Record<string, unknown> | undefined)?.source as string | undefined) ?? '',
              pageId: (data.pageid as number | undefined) ?? 0,
              url: ((data.content_urls as Record<string, Record<string, string>> | undefined)?.desktop?.page) ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
            });
    },
  });
  site.command('page', {
    description: 'Get full Wikipedia page content',
    result: pageResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      title: z.string().describe('Page title')
    }),
    handler: async (p, _ctx) => {
      const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(p.title)}&format=json&prop=text&section=0`;
            const data = await fetchJson(url) as JsonObject;
            if (data.error) return fail(`Error: ${(data.error as Record<string, unknown> | undefined)?.info ?? ''}`);
            const text = ((data.parse as Record<string, Record<string, string>> | undefined)?.text?.['*'] ?? '').replace(/<[^>]+>/g, '').trim();
            return ok({
              title: ((data.parse as Record<string, unknown> | undefined)?.title as string | undefined) ?? (p as Record<string, unknown>).title,
              text: text.slice(0, 5000) + (text.length > 5000 ? '...' : ''),
              pageId: ((data.parse as Record<string, unknown> | undefined)?.pageid as number | undefined) ?? 0,
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
            });
    },
  });
  site.command('random', {
    description: 'Get random Wikipedia article summary',
    result: summaryResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({}),
    handler: async (_p, _ctx) => {
      const data = await fetchJson('https://en.wikipedia.org/api/rest_v1/page/random/summary') as JsonObject;
            return ok({
              title: data.title ?? '',
              extract: data.extract ?? '',
              description: (data.description as string | undefined) ?? '',
              thumbnail: ((data.thumbnail as Record<string, unknown> | undefined)?.source as string | undefined) ?? '',
              pageId: (data.pageid as number | undefined) ?? 0,
              url: ((data.content_urls as Record<string, Record<string, string>> | undefined)?.desktop?.page) ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(((data.title as string | undefined) ?? '').replace(/ /g, '_'))}`,
            });
    },
  });
  site.command('trending', {
    description: 'Get most viewed Wikipedia articles for a given day',
    result: trendingResult,
    loginRequired: 'none',
    scope: 'project',
    parameters: z.object({
      year: z.coerce.number().optional().describe('Year (default: today)'),
            month: z.coerce.number().optional().describe('Month 1-12 (default: today)'),
            day: z.coerce.number().optional().describe('Day 1-31 (default: today)'),
            limit: z.coerce.number().optional().default(20).describe('Max results')
    }),
    handler: async (p, _ctx) => {
      const today = new Date();
            const year = p.year ?? today.getFullYear();
            const month = String(p.month ?? (today.getMonth() + 1)).padStart(2, '0');
            const day = String(p.day ?? today.getDate()).padStart(2, '0');
            const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia.org/all-access/${year}/${month}/${day}`;
            const data = await fetchJson(url) as JsonObject;
            const articles = (((data.items as Record<string, { articles?: Record<string, unknown>[] }>[] | undefined)?.[0]?.articles) ?? []) as Record<string, unknown>[];
            interface TopviewRow { article?: string; views?: number }
            const results = articles.slice(0, p.limit || 20).map((a: TopviewRow, i: number) => ({
              rank: i + 1,
              title: a.article ?? '',
              views: a.views ?? 0,
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent((a.article ?? '').replace(/ /g, '_'))}`,
            }));
            if (results.length === 0) return fail('No trending articles found');
            return ok(results);
    },
  });
}
