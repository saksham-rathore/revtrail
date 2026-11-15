const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export class DomainValidationError extends Error {
  constructor(message = "Enter a valid domain, such as example.com.") {
    super(message);
    this.name = "DomainValidationError";
  }
}

/** Return a canonical hostname without protocol, www, port, path, or query. */
export function normalizeDomain(input: string): string {
  const value = input.trim();
  if (!value || /\s/.test(value) || value.includes("\\")) {
    throw new DomainValidationError();
  }

  let hostname: string;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.username || url.password) throw new DomainValidationError();
    hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    throw new DomainValidationError();
  }

  hostname = hostname.replace(/^www\./, "");
  if (hostname.length > 253 || (hostname !== "localhost" && !hostname.includes("."))) {
    throw new DomainValidationError();
  }

  const labels = hostname.split(".");
  if (labels.some((label) => label.length > 63 || !DOMAIN_LABEL.test(label))) {
    throw new DomainValidationError();
  }

  return hostname;
}
