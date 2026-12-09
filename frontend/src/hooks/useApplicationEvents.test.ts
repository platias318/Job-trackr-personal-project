import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeEvent } from "@/test/factories";

const service = vi.hoisted(() => ({
  getEvents: vi.fn(),
}));

vi.mock("@/services/application.service", () => ({ applicationService: service }));

import { useApplicationEvents } from "./useApplicationEvents";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useApplicationEvents", () => {
  it("starts loading, then exposes the events", async () => {
    const events = [makeEvent()];
    service.getEvents.mockResolvedValue(events);

    const { result } = renderHook(() => useApplicationEvents());

    expect(result.current.loading).toBe(true);
    expect(result.current.events).toEqual([]);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toBe(events);
  });

  it("falls back to an empty history when the request fails", async () => {
    service.getEvents.mockRejectedValue(new Error("nope"));

    const { result } = renderHook(() => useApplicationEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toEqual([]);
  });
});
