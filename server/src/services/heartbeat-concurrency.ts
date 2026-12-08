/**
 * Global concurrency ceiling for agent runs.
 *
 * Each agent already caps its own concurrent runs via `maxConcurrentRuns`, but
 * nothing bounds the TOTAL across all agents/companies. When many agents become
 * due on the same scheduler tick, every one claims its own slots and the host
 * tries to spawn them all at once — each run is a heavy Node + CLI + browser
 * process. On a small host without swap this surfaced as `spawn .../run.sh EAGAIN`.
 *
 * `PAPERCLIP_MAX_CONCURRENT_RUNS` sets a machine-wide ceiling. Overflow stays
 * queued and drains on later ticks. The ceiling is best-effort (enforced per
 * claim without a global lock, so it may overshoot slightly under concurrent
 * claims), which is acceptable for a protective guard.
 */

/**
 * Resolve the configured global ceiling from the environment.
 * Returns `0` when unset or invalid, meaning "unlimited" (the default behavior).
 */
export function resolveGlobalMaxConcurrentRuns(
  env: NodeJS.ProcessEnv = process.env,
): number {
  const raw = env.PAPERCLIP_MAX_CONCURRENT_RUNS;
  if (raw === undefined) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return parsed;
}

/**
 * Clamp the slots an agent would otherwise claim to what the global ceiling
 * still allows.
 *
 * @param agentAvailable Slots the agent could claim from its own policy (>= 0).
 * @param globalMax      Machine-wide ceiling; `<= 0` means unlimited.
 * @param globalRunning  Runs currently executing across all agents (>= 0).
 */
export function clampRunSlotsToGlobalCeiling(
  agentAvailable: number,
  globalMax: number,
  globalRunning: number,
): number {
  if (agentAvailable <= 0) return 0;
  if (globalMax <= 0) return agentAvailable; // unlimited
  const globalAvailable = Math.max(0, globalMax - globalRunning);
  return Math.min(agentAvailable, globalAvailable);
}
