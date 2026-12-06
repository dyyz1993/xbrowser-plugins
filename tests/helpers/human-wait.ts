/**
 * HumanWaitRequiredError — the fail-closed error of `ctx.waitForHuman`, for plugin unit tests.
 *
 * The canonical class lives in the xbrowser runtime (`src/plugin/human-wait.ts`): the real
 * executor throws its own instance. In these unit tests the mock `ctx.waitForHuman` rejects
 * with this copy, and the assertions compare against the same copy — identity holds inside
 * this repo. The real-runtime behaviour (the executor failing closed, NEEDS_HUMAN envelopes)
 * is tested where that runtime lives, in dyyz1993/xbrowser.
 */
export class HumanWaitRequiredError extends Error {
  readonly code = 'NEEDS_HUMAN' as const;

  constructor(
    message: string,
    readonly reason: string,
    readonly taskName?: string,
  ) {
    super(message);
    this.name = 'HumanWaitRequiredError';
  }
}

export function isHumanWaitRequiredError(error: unknown): error is HumanWaitRequiredError {
  return (
    error instanceof HumanWaitRequiredError ||
    (typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'NEEDS_HUMAN')
  );
}
