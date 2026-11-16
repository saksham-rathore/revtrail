"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemeMode = "system" | "light" | "dark";
const ThemeContext = createContext<{ mode: ThemeMode; setMode: (mode: ThemeMode) => void }>({
  mode: "system",
  setMode: () => {},
});

/** Runs before hydration so the browser paints the persisted theme immediately. */
export const themeScript = `(function(){try{var m=localStorage.getItem('revtrail-theme');var d=m==='dark'||(m!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}})()`;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  useEffect(() => {
    try {
      const stored = localStorage.getItem("revtrail-theme");
      if (stored === "light" || stored === "dark") setModeState(stored);
    } catch {
      /* Storage may be unavailable. */
    }
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        mode === "system" ? (media.matches ? "dark" : "light") : mode;
    };
    // The initial script already set the theme; wait for storage to be read before applying.
    try {
      if (
        mode !== "system" ||
        !["light", "dark"].includes(localStorage.getItem("revtrail-theme") ?? "")
      )
        apply();
    } catch {
      apply();
    }
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [mode]);
  const setMode = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem("revtrail-theme", next);
    } catch {
      /* Keep the in-memory preference. */
    }
    const root = document.documentElement;
    root.classList.add("theme-transition");
    root.dataset.theme =
      next === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : next;
    window.setTimeout(() => root.classList.remove("theme-transition"), 220);
    setModeState(next);
  }, []);
  return <ThemeContext.Provider value={{ mode, setMode }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
