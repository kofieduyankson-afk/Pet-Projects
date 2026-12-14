
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type UserTheme = "EMBER" | "PINK";

type ThemeContextType = {
  theme: UserTheme;
  mode: "PROJECT_MANAGEMENT" | "GOSSIP_TRACKER";
  loading: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<UserTheme>("EMBER");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadTheme() {
      try {
        const response = await fetch("/api/user/theme", {
          cache: "no-store",
        });

        if (!response.ok) {
          const errorBody = await response.text();

          throw new Error(
            `Theme request failed (${response.status}): ${errorBody}`,
          );
        }

        const data = await response.json();

        if (data.theme !== "EMBER" && data.theme !== "PINK") {
          throw new Error("Invalid theme received from server.");
        }

        if (!cancelled) {
          setTheme(data.theme);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("[THEME_LOAD]", error);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTheme();

    return () => {
      cancelled = true;
    };
  }, []);

  const mode =
    theme === "PINK" ? "GOSSIP_TRACKER" : "PROJECT_MANAGEMENT";

  return (
    <ThemeContext.Provider value={{ theme, mode, loading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useUserTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useUserTheme must be used inside ThemeProvider",
    );
  }

  return context;
}
