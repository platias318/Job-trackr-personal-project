import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ThemeProvider } from "@/context/ThemeProvider";
import {
  installMatchMedia,
  setSystemPrefersDark,
} from "@/test/media";

import { useThemeMode } from "./useThemeMode";

const setup = () => renderHook(() => useThemeMode(), { wrapper: ThemeProvider });

const readStoredAppearance = () =>
  JSON.parse(localStorage.getItem("appearance") ?? "null");

describe("theme mode", () => {
  it("defaults to dark with the indigo accent", () => {
    const { result } = setup();

    expect(result.current.mode).toBe("dark");
    expect(result.current.isDark).toBe(true);
    expect(result.current.accent).toBe("indigo");
    expect(readStoredAppearance()).toEqual({ mode: "dark", accent: "indigo" });
  });

  it("restores a saved appearance", () => {
    localStorage.setItem(
      "appearance",
      JSON.stringify({ mode: "light", accent: "rose" }),
    );

    const { result } = setup();

    expect(result.current.isDark).toBe(false);
    expect(result.current.accent).toBe("rose");
  });

  it("migrates the legacy theme key", () => {
    localStorage.setItem("theme", "light");

    const { result } = setup();

    expect(result.current.isDark).toBe(false);
    expect(localStorage.getItem("theme")).toBeNull();
    expect(readStoredAppearance()).toEqual({ mode: "light", accent: "indigo" });
  });

  it("treats unknown saved values as the defaults", () => {
    localStorage.setItem(
      "appearance",
      JSON.stringify({ mode: "purple", accent: "neon" }),
    );

    const { result } = setup();

    expect(result.current.mode).toBe("dark");
    expect(result.current.accent).toBe("indigo");
  });

  it("toggles and remembers the choice", () => {
    const { result } = setup();

    act(() => result.current.toggleTheme());
    expect(result.current.isDark).toBe(false);
    expect(result.current.mode).toBe("light");
    expect(readStoredAppearance()).toEqual({ mode: "light", accent: "indigo" });

    act(() => result.current.toggleTheme());
    expect(result.current.isDark).toBe(true);
    expect(result.current.mode).toBe("dark");
  });

  it("follows the OS while in system mode", () => {
    installMatchMedia(true);
    localStorage.setItem(
      "appearance",
      JSON.stringify({ mode: "system", accent: "indigo" }),
    );

    const { result } = setup();

    expect(result.current.resolvedMode).toBe("dark");
    expect(result.current.isDark).toBe(true);

    act(() => setSystemPrefersDark(false));

    expect(result.current.resolvedMode).toBe("light");
    expect(result.current.isDark).toBe(false);
  });

  it("updates the accent", () => {
    const { result } = setup();

    act(() => result.current.setAccent("emerald"));

    expect(result.current.accent).toBe("emerald");
  });

  it("resets to the defaults", () => {
    localStorage.setItem(
      "appearance",
      JSON.stringify({ mode: "light", accent: "sky" }),
    );

    const { result } = setup();
    act(() => result.current.resetAppearance());

    expect(result.current.mode).toBe("dark");
    expect(result.current.accent).toBe("indigo");
  });
});
