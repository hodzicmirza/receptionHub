import { createContext, useContext, useEffect, ReactNode } from "react";

interface ThemeContextValue {
  theme: "dark";
  resolvedTheme: "dark";
  setTheme: () => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  }, []);

  const noop = () => {};

  return (
    <ThemeContext.Provider value={{ theme: "dark", resolvedTheme: "dark", setTheme: noop, toggle: noop }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be inside ThemeProvider");
  return ctx;
}
