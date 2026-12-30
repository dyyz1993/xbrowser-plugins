// The OpenCLI migration added a site scaffold. Commands followed later. See NOTICE and LICENSE.
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { ok, fail } from '@dyyz1993/xcli-core';
import type { JsonObject } from '@xbrowser/plugin-kit/json-types';
import { fetchJson } from '@xbrowser/plugin-kit/api-fetch';

const listResponse = z.array(z.looseObject({ id: z.string(), title: z.string() }));

const pageResult = z.array(z.object({
  id: z.string(),
  title: z.string(),
  space: z.string(),
  url: z.string(),
}));

const searchResult = z.array(z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  url: z.string(),
  excerpt: z.string(),
}));

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'confluence',
    url: 'https://www.atlassian.com/software/confluence',
    description: 'Confluence - 团队文档',
    requiresLogin: true,
    // Project commands authenticate with the API, not a browser session.
    isLogin: async (ctx) => 'auth' in connection(ctx),
  });

  // Keep host and credentials paired. A browser debugging URL is never an API tenant.
  function connection(ctx: object): { error: string } | { base: string; auth: string } {
    const explicit = 'authorization' in ctx || 'domain' in ctx;
    const auth = explicit ? ('authorization' in ctx && ctx.authorization) : process.env.ATLASSIAN_AUTHORIZATION;
    const domain = explicit ? ('domain' in ctx && ctx.domain) : process.env.ATLASSIAN_DOMAIN;
    if (typeof auth !== 'string' || !auth.trim()) return { error: '需要 Authorization，请配置 ATLASSIAN_AUTHORIZATION' };
    if (typeof domain !== 'string' || !/^(?!xxx\.)[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.atlassian\.net$/i.test(domain)) {
      return { error: '请设置 ATLASSIAN_DOMAIN 为实际的团队域名，如 team.atlassian.net' };
    }
    return { base: `https://${domain}/wiki`, auth };
  }

  site.command('pages', {
    description: '列出 Confluence 页面',
    scope: 'project',
    loginRequired: 'required',
    result: pageResult,
    parameters: z.object({
      space: z.string().optional().describe('空间 key'),
      limit: z.coerce.number().optional().default(10).describe('返回数量'),
    }),
    handler: async (p, ctx) => {
      const config = connection(ctx);
      if ('error' in config) return fail(config.error);
      const { base, auth } = config;
      const cql = p.space ? `space=${JSON.stringify(p.space)} AND type=page` : 'type=page';
      const url = `${base}/rest/api/content/search?expand=space&cql=${encodeURIComponent(cql)}&limit=${p.limit ?? 10}`;
      try {
        const data = await fetchJson(url, { headers: { Authorization: auth } }) as JsonObject;
        if (data?.errorMessages || data?.errors) return fail('服务拒绝了查询，请核对访问权限与查询条件');
        const items = listResponse.safeParse(data?.results);
        if (!items.success) return {
          ...fail('服务返回的列表结构与预期不符'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' },
        };
        const results = items.data.map((r: Record<string, unknown>) => ({
          id: String(r.id ?? ''),
          title: String(r.title ?? ''),
          space: String((r.space as Record<string, unknown>)?.key ?? ''),
          url: `${base}/pages/viewpage.action?pageId=${r.id}`,
        }));
        if (!results.length) return fail('未找到页面');
        return ok(results.map((r, i) => ({ ...r, rank: i + 1 })));
      } catch (e) { return fail(`API 请求失败: ${e instanceof Error ? e.message : String(e)}`); }
    },
  });

  site.command('search', {
    description: '搜索 Confluence 内容',
    scope: 'project',
    loginRequired: 'required',
    result: searchResult,
    parameters: z.object({
      query: z.string().describe('搜索关键词'),
      limit: z.coerce.number().optional().default(10).describe('返回数量'),
    }),
    handler: async (p, ctx) => {
      const config = connection(ctx);
      if ('error' in config) return fail(config.error);
      const { base, auth } = config;
      const url = `${base}/rest/api/content/search?cql=${encodeURIComponent(`text~${JSON.stringify(p.query)}`)}&limit=${p.limit ?? 10}`;
      try {
        const data = await fetchJson(url, { headers: { Authorization: auth } }) as JsonObject;
        if (data?.errorMessages || data?.errors) return fail('服务拒绝了查询，请核对访问权限与查询条件');
        const items = listResponse.safeParse(data?.results);
        if (!items.success) return {
          ...fail('服务返回的列表结构与预期不符'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' },
        };
        const results = items.data.map((r: Record<string, unknown>) => ({
          id: String(r.id ?? ''),
          title: String(r.title ?? ''),
          type: String(r.type ?? ''),
          url: `${base}${r._links ? (r._links as Record<string, unknown>).webui : ''}`,
          excerpt: String(r.excerpt ?? '').slice(0, 200),
        }));
        if (!results.length) return fail(`未找到匹配 "${p.query}" 的内容`);
        return ok(results.map((r, i) => ({ ...r, rank: i + 1 })));
      } catch (e) { return fail(`API 请求失败: ${e instanceof Error ? e.message : String(e)}`); }
    },
  });
}
