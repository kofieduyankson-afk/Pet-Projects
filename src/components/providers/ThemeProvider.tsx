
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemeName = "EMBER" | "MIDNIGHT" | "FOREST";

interface ThemeContextType {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => Promise<void>;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>("EMBER");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const response = await fetch("/api/settings", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const result = await response.json();

        if (
          active &&
          ["EMBER", "MIDNIGHT", "FOREST"].includes(result.user?.theme)
        ) {
          setThemeState(result.user.theme);
        }
      } catch (error) {
        console.error("[THEME_LOAD]", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTheme();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme.toLowerCase();
  }, [theme]);

  const setTheme = useCallback(async (nextTheme: ThemeName) => {
    const previousTheme = theme;

    setThemeState(nextTheme);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextTheme }),
      });

      if (!response.ok) {
        throw new Error("Could not save theme preference.");
      }
    } catch (error) {
      setThemeState(previousTheme);
      document.documentElement.dataset.theme =
        previousTheme.toLowerCase();

      throw error;
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, loading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider.");
  }

  return context;
}
