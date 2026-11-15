export type ProxyGeoHints = {
  country?: string;
  region?: string;
  city?: string;
};

export type ProxyRequestInfo = {
  clientIp: string;
  connectingIp: string;
  geo: ProxyGeoHints;
};

export function isIpLiteral(value: string): boolean {
  const ip = value.trim();
  const octets = ip.split(".");
  if (
    octets.length === 4 &&
    octets.every((octet) => /^(?:0|[1-9]\d{0,2})$/.test(octet) && Number(octet) <= 255)
  ) {
    return true;
  }

  if (!ip.includes(":") || /[[\]%]/.test(ip)) return false;
  try {
    return new URL(`http://[${ip}]/`).hostname.length > 0;
  } catch {
    return false;
  }
}

/** Read trusted proxy metadata without retaining it in event data. */
export function readProxyRequest(headers: Headers): ProxyRequestInfo | undefined {
  if (!headers.has("x-revtrail-client-ip")) return undefined;

  const connectingIp = headers.get("cf-connecting-ip")?.trim() ?? "";
  const forwardedIp = headers.get("x-revtrail-client-ip")?.trim() ?? "";
  const country = headers.get("x-revtrail-country");
  const region = headers.get("x-revtrail-region");
  const city = headers.get("x-revtrail-city");

  return {
    clientIp: isIpLiteral(forwardedIp) ? forwardedIp : connectingIp,
    connectingIp,
    geo: {
      ...(country === null ? {} : { country }),
      ...(region === null ? {} : { region }),
      ...(city === null ? {} : { city }),
    },
  };
}
