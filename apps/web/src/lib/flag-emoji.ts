/** Build the Unicode regional-indicator flag for an ISO 3166-1 alpha-2 code. */
export function flagEmoji(countryCode: string | null | undefined): string {
  const code = countryCode?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ") return "🌐";
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}
