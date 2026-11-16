"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { CheckIcon, CopyIcon } from "./icons";
import { PillTabs } from "./primitives";
import { Button } from "./settings";
import styles from "./settings.module.css";

/* ---------- Toasts ---------- */
type Toast = { id: number; message: string; tone: "success" | "error" };
const ToastContext = createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active) window.clearTimeout(timer);
    };
  }, []);

  const push = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = nextId.current++;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3800);
    timers.current.add(timer);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className={styles.toasts} aria-live="polite">
        {toasts.map((toast) => (
          <div className={styles.toast} data-tone={toast.tone} key={toast.id} role="status">
            <span className={styles.toastIcon}>
              <CheckIcon />
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- Clipboard ---------- */
export function useCopy(value: string, onFail?: () => void) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      onFail?.();
    }
  }, [value, onFail]);
  return { copied, copy };
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "secondary",
  small = true,
  icon = true,
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: "primary" | "secondary" | "ghost";
  small?: boolean;
  icon?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const { copied, copy } = useCopy(value, () => setFailed(true));
  return (
    <Button
      variant={variant}
      small={small}
      onClick={() => {
        setFailed(false);
        void copy();
      }}
      data-copied={copied}
      aria-live="polite"
    >
      {icon && (copied ? <CheckIcon data-check /> : <CopyIcon />)}
      {failed ? "Copy failed" : copied ? copiedLabel : label}
    </Button>
  );
}

/** Read-only value with a copy button, for webhook URLs and similar. */
export function CopyField({ value, label }: { value: string; label: string }) {
  return (
    <fieldset className={styles.copyField} aria-label={label}>
      <code title={value}>{value}</code>
      <CopyButton value={value} label="Copy" variant="ghost" />
    </fieldset>
  );
}

/** Single code block with a copy button. */
export function CodeBlock({
  code,
  copyValue,
  label = "Copy",
}: {
  code: string;
  copyValue?: string;
  label?: string;
}) {
  return (
    <div className={styles.code}>
      <pre className={styles.codeBody}>
        <code>{code}</code>
      </pre>
      <div className={styles.codeCopy}>
        <CopyButton value={copyValue ?? code} label={label} />
      </div>
    </div>
  );
}

/** Tabbed code block: pill tabs, cross-fading content and a copy button. */
export function CodeTabs<T extends string>({
  label,
  tabs,
  copyLabel = "Copy",
}: {
  label: string;
  tabs: { value: T; label: string; code: string; copyValue?: string }[];
  copyLabel?: string;
}) {
  const [value, setValue] = useState<T>(tabs[0]?.value as T);
  const active = tabs.find((tab) => tab.value === value) ?? tabs[0];
  if (!active) return null;
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div>
        <PillTabs
          label={label}
          tabs={tabs.map(({ value, label }) => ({ value, label }))}
          value={value}
          onChange={setValue}
        />
      </div>
      <div className={styles.code}>
        <pre className={styles.codeBody} key={active.value}>
          <code>{active.code}</code>
        </pre>
        <div className={styles.codeCopy}>
          <CopyButton value={active.copyValue ?? active.code} label={copyLabel} />
        </div>
      </div>
    </div>
  );
}
