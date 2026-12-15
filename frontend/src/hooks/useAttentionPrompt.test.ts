import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeApplication } from "@/test/factories";
import { getAttentionSnoozes } from "@/utils/attentionStorage";
import { addDaysToDateString, todayString } from "@/utils/followUp";

import { useAttentionPrompt } from "./useAttentionPrompt";

const oldApplied = () =>
  makeApplication({
    id: 1,
    status: "Applied",
    date_applied: `${addDaysToDateString(todayString(), -40)}T00:00:00.000Z`,
  });

describe("useAttentionPrompt", () => {
  it("opens with candidates and records today's check", () => {
    const today = todayString();
    const app = oldApplied();

    const { result } = renderHook(() =>
      useAttentionPrompt({ userId: 1, applications: [app], events: [] }),
    );

    expect(result.current.open).toBe(true);
    expect(result.current.suggestions.map((s) => s.application.id)).toEqual([
      1,
    ]);
    expect(localStorage.getItem("attention-prompted:1")).toBe(today);
  });

  it("does not open again on the same day", () => {
    const app = oldApplied();

    const first = renderHook(() =>
      useAttentionPrompt({ userId: 1, applications: [app], events: [] }),
    );
    expect(first.result.current.open).toBe(true);
    first.unmount();

    const second = renderHook(() =>
      useAttentionPrompt({ userId: 1, applications: [app], events: [] }),
    );
    expect(second.result.current.open).toBe(false);
    expect(second.result.current.suggestions).toEqual([]);
  });

  it("marks the day as checked even when nothing qualifies", () => {
    const fresh = makeApplication({
      id: 1,
      status: "Applied",
      date_applied: `${todayString()}T00:00:00.000Z`,
    });

    const { result } = renderHook(() =>
      useAttentionPrompt({ userId: 2, applications: [fresh], events: [] }),
    );

    expect(result.current.open).toBe(false);
    expect(localStorage.getItem("attention-prompted:2")).toBe(todayString());
  });

  it("keeps an application and snoozes it for 30 days", () => {
    const app = oldApplied();
    const { result } = renderHook(() =>
      useAttentionPrompt({ userId: 1, applications: [app], events: [] }),
    );

    act(() => {
      result.current.keep(app);
    });

    expect(getAttentionSnoozes(1)).toEqual({
      "1": {
        status: "Applied",
        until: addDaysToDateString(todayString(), 30),
      },
    });
    expect(result.current.open).toBe(false);
    expect(result.current.suggestions).toEqual([]);
  });

  it("dismisses without forgetting the candidates and drops resolved rows", () => {
    const first = oldApplied();
    const second = makeApplication({
      id: 2,
      status: "Ghosted",
      updated_at: `${addDaysToDateString(todayString(), -10)}T09:00:00.000Z`,
    });

    const { result } = renderHook(() =>
      useAttentionPrompt({
        userId: 1,
        applications: [first, second],
        events: [],
      }),
    );

    act(() => {
      result.current.dismiss();
    });
    expect(result.current.open).toBe(false);
    expect(result.current.suggestions).toHaveLength(2);

    act(() => {
      result.current.removeSuggestion(1);
    });
    expect(result.current.suggestions.map((s) => s.application.id)).toEqual([
      2,
    ]);
  });
});
