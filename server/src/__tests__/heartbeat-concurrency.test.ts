import { describe, expect, it } from "vitest";
import {
  clampRunSlotsToGlobalCeiling,
  resolveGlobalMaxConcurrentRuns,
} from "../services/heartbeat-concurrency.js";

describe("resolveGlobalMaxConcurrentRuns", () => {
  it("returns 0 (unlimited) when unset", () => {
    expect(resolveGlobalMaxConcurrentRuns({})).toBe(0);
  });

  it("parses a positive integer", () => {
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "6" })).toBe(6);
  });

  it("trims surrounding whitespace", () => {
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "  8 " })).toBe(8);
  });

  it("treats zero, negative, and non-numeric values as unlimited", () => {
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "0" })).toBe(0);
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "-3" })).toBe(0);
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "abc" })).toBe(0);
    expect(resolveGlobalMaxConcurrentRuns({ PAPERCLIP_MAX_CONCURRENT_RUNS: "" })).toBe(0);
  });
});

describe("clampRunSlotsToGlobalCeiling", () => {
  it("returns the agent's own slots when the ceiling is unlimited", () => {
    expect(clampRunSlotsToGlobalCeiling(5, 0, 100)).toBe(5);
  });

  it("returns 0 when the agent has no slots", () => {
    expect(clampRunSlotsToGlobalCeiling(0, 10, 0)).toBe(0);
  });

  it("does not reduce slots while under the ceiling", () => {
    // agent wants 2, ceiling 10, 3 already running -> 7 global slots -> keep 2
    expect(clampRunSlotsToGlobalCeiling(2, 10, 3)).toBe(2);
  });

  it("clamps to the remaining global headroom", () => {
    // agent wants 4, ceiling 6, 4 already running -> only 2 global slots left
    expect(clampRunSlotsToGlobalCeiling(4, 6, 4)).toBe(2);
  });

  it("returns 0 when the ceiling is already reached or exceeded", () => {
    expect(clampRunSlotsToGlobalCeiling(3, 6, 6)).toBe(0);
    expect(clampRunSlotsToGlobalCeiling(3, 6, 9)).toBe(0);
  });
});
