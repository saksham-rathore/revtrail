export function watchPath(onChange: () => void): void {
  try {
    const history = window.history;
    const notify = () => {
      try {
        onChange();
      } catch {}
    };
    for (const key of ["pushState", "replaceState"] as const) {
      const original = history[key];
      const wrapped = function (this: History, ...args: Parameters<History[typeof key]>) {
        const result = original.apply(this, args as never);
        notify();
        return result;
      } as History[typeof key];
      try {
        history[key] = wrapped;
      } catch {
        // Some browsers freeze history methods; popstate still covers back/forward.
      }
    }
    window.addEventListener("popstate", notify);
  } catch {
    // SPA support is optional on unusual host objects.
  }
}
