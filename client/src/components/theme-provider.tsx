import { createContext, useContext, useEffect, useState, useCallback } from "react";

type Theme = "light" | "dark" | "auto";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getAutoTheme(): "light" | "dark" {
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6 ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return (localStorage.getItem("theme") as Theme) || "light";
  });
  
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const stored = localStorage.getItem("theme") as Theme;
    if (stored === "dark") return "dark";
    if (stored === "auto") return getAutoTheme();
    return "light";
  });

  const updateResolvedTheme = useCallback(() => {
    let newResolved: "light" | "dark";
    if (theme === "auto") {
      newResolved = getAutoTheme();
    } else {
      newResolved = theme;
    }
    setResolvedTheme(newResolved);
    
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(newResolved);
    
    // Update theme-color meta tag for status bar
    const themeColorMeta = document.getElementById("theme-color-meta");
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", newResolved === "dark" ? "#1a1a1a" : "#ffffff");
    }
  }, [theme]);

  useEffect(() => {
    updateResolvedTheme();
  }, [theme, updateResolvedTheme]);

  useEffect(() => {
    if (theme === "auto") {
      const interval = setInterval(() => {
        updateResolvedTheme();
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [theme, updateResolvedTheme]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
