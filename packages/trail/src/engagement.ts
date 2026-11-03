const MAX_DURATION = 86_400_000;

export function createEngagement(onLeave: (durationMs: number) => void) {
  let elapsed = 0;
  let started: number | null = null;
  let sent = false;

  const now = () => Date.now();
  const visible = () => document.visibilityState !== "hidden";
  const resume = () => {
    if (!sent && started === null && visible()) started = now();
  };
  const pause = () => {
    if (started !== null) {
      elapsed += Math.max(0, now() - started);
      started = null;
    }
  };
  const leave = () => {
    try {
      pause();
      if (sent) return;
      sent = true;
      const duration = Math.min(MAX_DURATION, Math.floor(elapsed));
      if (duration >= 1000) onLeave(duration);
    } catch {
      sent = true;
    }
  };
  const onVisibility = () => {
    try {
      if (visible()) resume();
      else leave();
    } catch {
      // Visibility changes are best effort.
    }
  };
  try {
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", leave);
  } catch {
    // Timed engagement still works when listener installation is blocked.
  }

  return {
    start() {
      try {
        elapsed = 0;
        started = null;
        sent = false;
        resume();
      } catch {
        // A new view should not affect the site if timing APIs fail.
      }
    },
    leave,
  };
}
