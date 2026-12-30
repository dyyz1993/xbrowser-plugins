/**
 * Type declarations for `scripts/publish-plugins.mjs`.
 *
 * The implementation is plain ESM JavaScript (it runs in CI without any install step),
 * so tests import it through this file for types.
 */

export interface PluginPackage {
  name?: string;
  version?: string;
  description?: string;
  author?: string | { name?: string };
  license?: string;
  keywords?: string[];
  repository?: string | { url?: string };
  homepage?: string | { url?: string };
  xbrowser?: {
    slug?: string;
    version?: string;
    author?: string;
    license?: string;
    tags?: string[];
    sites?: string[];
    commands?: string[];
    repositoryUrl?: string;
    homepageUrl?: string;
    npmPackage?: string;
    seoDescription?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** A directory under plugins/ that is allowed on the marketplace. */
export interface PluginCandidate {
  /** Directory name under plugins/. */
  name: string;
  dir: string;
  pkg: PluginPackage;
  slug: string;
  version: string;
}

export type FetchLike = typeof fetch;

/** Outcome of `GET <market>/api/plugins/<slug>`. */
export interface RemoteLookup {
  ok: boolean;
  /** HTTP status, or null when the request never got a response. */
  status: number | null;
  /** Version on the market, or null when it could not be determined. */
  version: string | null;
  /** True only when the market answered 404: the plugin is new. */
  notFound: boolean;
  /** Short description when the request failed for a reason other than "not found". */
  error?: string;
}

export interface Decision {
  action: 'publish' | 'skip' | 'unknown';
  reason: string;
}

export interface PublishMetadata {
  [key: string]: unknown;
}

export interface Logger {
  log(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

export interface RunOptions {
  pluginsDir?: string;
  url?: string;
  token?: string;
  /** Only handle these slugs (`--only`). Empty = every publishable plugin. */
  only?: string[];
  /** Print what would be published without uploading. */
  dryRun?: boolean;
  /** Require a matching receipt and verify publicly approved versions by GET. */
  verifyPublic?: boolean;
  verifyOnly?: boolean;
  checkReviewQueue?: boolean;
  /** Injected clock for simulating the rate and cache windows in tests. */
  wait?: (ms: number) => Promise<void>;
  /** Injected for tests; defaults to the global fetch. */
  fetchImpl?: FetchLike;
  /** Injected for tests; defaults to console. */
  log?: Logger;
  /** Where to put the temporary tarballs; defaults to the OS temp directory. */
  tmpDir?: string;
}

export interface RunSummary {
  dryRun: boolean;
  /** Selected for upload (`slug@version`); in dry-run this is the plan. */
  wouldPublish: string[];
  /** Uploaded successfully (`slug@version(status)`); always empty in dry-run. */
  published: string[];
  pending: string[];
  /** Existing submissions and moderation decisions, never uploaded again. */
  historical: { pending: number; rejected: number; removed: number };
  awaiting: string[];
  rejected: string[];
  removed: string[];
  verified: string[];
  unverified: string[];
  /** `slug@local（线上 remote）` for plugins not above the market version. */
  skipped: string[];
  /** `slug（reason）` for plugins whose market version could not be determined; never uploaded. */
  unknown: string[];
  /** Slugs whose upload failed with something other than 403. */
  failed: string[];
  /** Slugs rejected with 403: the market entry belongs to another author. */
  forbidden: string[];
  /** Slugs named by `--only` that do not exist or are not publishable. */
  notFound: string[];
  exitCode: number;
}

export interface ParsedArgs {
  only: string[];
  dryRun: boolean;
  help: boolean;
  error?: string;
}

export const DEFAULT_MARKETPLACE_URL: string;
export const REQUIRED_MARKET_FILES: readonly string[];
export const TAR_EXCLUDES: readonly string[];
export const DEFAULT_PLUGINS_DIR: string;

/** Publishable = has `xbrowser.slug` and the three market files in the same directory. */
export function isPublishable(dir: string, pkg: PluginPackage): boolean;
/** Numeric comparison of the first three components; equal and pre-release variants are not "greater". */
export function versionGt(a: unknown, b: unknown): boolean;
/** `--only a,b` / `XBROWSER_PUBLISH_ONLY` → `['a', 'b']` (trimmed, empty entries dropped). */
export function parseOnly(value: string | null | undefined): string[];
/** Replace every occurrence of the token with `***`. */
export function redact(text: unknown, token: string | null | undefined): string;
export function findPublishablePlugins(pluginsDir: string): PluginCandidate[];
export function decide(candidate: PluginCandidate, remote: RemoteLookup): Decision;
export function buildMetadata(pkg: PluginPackage): PublishMetadata;
export function parseArgs(argv: string[]): ParsedArgs;
export function lookupRemote(slug: string, options: { url: string; fetchImpl?: FetchLike }): Promise<RemoteLookup>;
export function createTarball(
  directory: string,
  slug: string,
  version: string,
  options?: { tmpDir?: string },
): Promise<string>;
export function publishOne(
  candidate: PluginCandidate,
  options: { url: string; token: string; fetchImpl?: FetchLike; tmpDir?: string },
): Promise<Record<string, unknown>>;
export function run(options: RunOptions): Promise<RunSummary>;

export function readMarketMaterials(dir: string, pkg: PluginPackage): { readme: string; changelog: string };
export function readCommandDocs(dir: string, pkg: PluginPackage): Array<{ name: string; description: string }>;
