// The OpenCLI migration added a site scaffold. Commands followed later. See NOTICE and LICENSE.
import { z } from 'zod/v4';
import type { XCLIAPI } from '@dyyz1993/xcli-core';
import { ok, fail } from '@dyyz1993/xcli-core';
import type { JsonObject } from '@xbrowser/plugin-kit/json-types';
import { fetchJson } from '@xbrowser/plugin-kit/api-fetch';

const listResponse = z.array(z.looseObject({ key: z.string(), fields: z.looseObject({}) }));

const issueResult = z.array(z.object({
  key: z.string(),
  summary: z.string(),
  status: z.string(),
  assignee: z.string(),
  priority: z.string(),
  type: z.string(),
  url: z.string(),
}));

export default function (xcli: XCLIAPI): void {
  const site = xcli.createSite({
    name: 'jira',
    url: 'https://www.atlassian.com/software/jira',
    description: 'Jira - 项目管理',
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
    return { base: `https://${domain}`, auth };
  }

  site.command('issues', {
    description: '搜索 Jira Issues (JQL)',
    scope: 'project',
    loginRequired: 'required',
    result: issueResult,
    parameters: z.object({
      jql: z.string().optional().describe('JQL 查询语句，默认查询近 30 天创建的事项，按创建时间倒序'),
      limit: z.coerce.number().optional().default(10).describe('返回数量'),
    }),
    handler: async (p, ctx) => {
      const config = connection(ctx);
      if ('error' in config) return fail(config.error);
      const { base, auth } = config;
      const jql = p.jql || 'created >= -30d ORDER BY created DESC';
      const url = `${base}/rest/api/3/search/jql?fields=summary,status,assignee,priority,issuetype&jql=${encodeURIComponent(jql)}&maxResults=${p.limit ?? 10}`;
      try {
        const data = await fetchJson(url, { headers: { Authorization: auth } }) as JsonObject;
        if (data?.errorMessages || data?.errors) return fail('服务拒绝了查询，请核对访问权限与查询条件');
        const items = listResponse.safeParse(data?.issues);
        if (!items.success) return {
          ...fail('服务返回的列表结构与预期不符'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' },
        };
        const issues = items.data.map((issue: Record<string, unknown>) => {
          const fields = issue.fields as Record<string, unknown> | undefined;
          return {
            key: String(issue.key ?? ''),
            summary: String(fields?.summary ?? ''),
            status: String((fields?.status as Record<string, unknown>)?.name ?? ''),
            assignee: String((fields?.assignee as Record<string, unknown>)?.displayName ?? 'Unassigned'),
            priority: String((fields?.priority as Record<string, unknown>)?.name ?? ''),
            type: String((fields?.issuetype as Record<string, unknown>)?.name ?? ''),
            url: `${base}/browse/${issue.key}`,
          };
        });
        if (!issues.length) return fail('未找到 Issue');
        return ok(issues.map((r, i) => ({ ...r, rank: i + 1 })));
      } catch (e) { return fail(`API 请求失败: ${e instanceof Error ? e.message : String(e)}`); }
    },
  });

  site.command('issue', {
    description: '获取单个 Jira Issue 详情',
    scope: 'project',
    loginRequired: 'required',
    result: z.object({
      key: z.string(),
      summary: z.string(),
      description: z.string(),
      status: z.string(),
      assignee: z.string(),
      reporter: z.string(),
      type: z.string(),
      priority: z.string(),
      labels: z.array(z.string()),
      url: z.string(),
    }),
    parameters: z.object({
      key: z.string().describe('Issue key，如 PROJ-123'),
    }),
    handler: async (p, ctx) => {
      const config = connection(ctx);
      if ('error' in config) return fail(config.error);
      const { base, auth } = config;
      const url = `${base}/rest/api/3/issue/${encodeURIComponent(p.key)}`;
      try {
        const data = await fetchJson(url, { headers: { Authorization: auth } }) as JsonObject;
        if (data?.errorMessages || data?.errors) return fail('服务拒绝了查询，请核对访问权限与事项编号');
        if (typeof data?.key !== 'string' || !data.fields || typeof data.fields !== 'object' || Array.isArray(data.fields)) {
          return { ...fail('Jira 事项结构与预期不符'), data: { code: 'RESPONSE_SCHEMA_MISMATCH' } };
        }
        const fields = data.fields as Record<string, unknown>;
        return ok({
          key: String(data?.key ?? p.key),
          summary: String(fields?.summary ?? ''),
          description: String((fields?.description as Record<string, unknown>)?.text ?? '').slice(0, 500),
          status: String((fields?.status as Record<string, unknown>)?.name ?? ''),
          assignee: String((fields?.assignee as Record<string, unknown>)?.displayName ?? 'Unassigned'),
          reporter: String((fields?.reporter as Record<string, unknown>)?.displayName ?? ''),
          type: String((fields?.issuetype as Record<string, unknown>)?.name ?? ''),
          priority: String((fields?.priority as Record<string, unknown>)?.name ?? ''),
          labels: (fields?.labels as string[]) ?? [],
          url: `${base}/browse/${p.key}`,
        });
      } catch (e) { return fail(`API 请求失败: ${e instanceof Error ? e.message : String(e)}`); }
    },
  });
}
