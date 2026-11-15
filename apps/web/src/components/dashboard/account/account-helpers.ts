export type AccountLink = { id: string; providerId: string };

export function canUnlinkAccount(accountId: string, accounts: readonly AccountLink[]) {
  return accounts.some((account) => account.id === accountId) && accounts.length > 1;
}

export function getSessionAgentLabel(userAgent: string | null | undefined) {
  if (!userAgent) return "Unknown browser on unknown device";

  const browser = /Edg\//i.test(userAgent)
    ? "Edge"
    : /OPR\//i.test(userAgent)
      ? "Opera"
      : /(?:Chrome|CriOS)\//i.test(userAgent)
        ? "Chrome"
        : /Firefox\//i.test(userAgent)
          ? "Firefox"
          : /Safari\//i.test(userAgent) && /Version\//i.test(userAgent)
            ? "Safari"
            : /Chromium\//i.test(userAgent)
              ? "Chromium"
              : /(?:MSIE |Trident\/)/i.test(userAgent)
                ? "Internet Explorer"
                : "Unknown browser";

  const os = /(?:iPhone|iPad|iPod).*OS /i.test(userAgent)
    ? "iOS"
    : /Android/i.test(userAgent)
      ? "Android"
      : /Mac OS X|Macintosh/i.test(userAgent)
        ? "macOS"
        : /Windows NT/i.test(userAgent)
          ? "Windows"
          : /CrOS/i.test(userAgent)
            ? "ChromeOS"
            : /Linux/i.test(userAgent)
              ? "Linux"
              : "unknown device";

  return `${browser} on ${os}`;
}
