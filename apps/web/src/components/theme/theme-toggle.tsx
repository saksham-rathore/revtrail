"use client";

import { type ThemeMode, useTheme } from "./theme-provider";
import styles from "./theme-toggle.module.css";

const options: { value: ThemeMode; label: string; path: React.ReactNode }[] = [
  {
    value: "system",
    label: "System",
    path: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
  },
  {
    value: "light",
    label: "Light",
    path: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </>
    ),
  },
  {
    value: "dark",
    label: "Dark",
    path: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
  },
];
/** Compact, reusable System / Light / Dark selector. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { mode, setMode } = useTheme();
  const cycle = () => setMode(mode === "system" ? "light" : mode === "light" ? "dark" : "system");
  if (compact) {
    const current = options.find((option) => option.value === mode);
    if (!current) return null;
    return (
      <button
        className={styles.compact}
        type="button"
        aria-label={`Theme: ${current.label}. Change theme`}
        title={`Theme: ${current.label}`}
        onClick={cycle}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {current.path}
        </svg>
      </button>
    );
  }
  return (
    <fieldset className={styles.toggle} aria-label="Color theme">
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-label={`${option.label} theme`}
          title={option.label}
          aria-pressed={mode === option.value}
          onClick={() => setMode(option.value)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {option.path}
          </svg>
        </button>
      ))}
    </fieldset>
  );
}
