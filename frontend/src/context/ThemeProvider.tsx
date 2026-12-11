import { useEffect, useState } from "react";

import { ThemeContext } from "./ThemeContext";

const themeColors = {
  light: "#0b1a33",
  dark: "#101c36",
} as const;

const readStoredIsDark = (): boolean => {
  try {
    // Dark is the starting mode; a saved light preference is the exception.
    return localStorage.getItem("theme") !== "light";
  } catch {
    return true;
  }
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [isDark, setIsDark] = useState<boolean>(readStoredIsDark);

  useEffect(() => {
    const mode = isDark ? "dark" : "light";

    try {
      localStorage.setItem("theme", mode);
    } catch {
      // Storage can be blocked; the choice still applies for this session.
    }

    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", themeColors[mode]);
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  return (
    <ThemeContext value={{ isDark, toggleTheme }}>{children}</ThemeContext>
  );
};
