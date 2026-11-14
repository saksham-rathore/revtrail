# Event shape

The browser sends the following fields:

```ts
{
  site: string;
  type: "pageview" | "custom" | "revenue";
  name?: string;
  path: string;
  referrer: string;
  vid: string;
  sid: string;
  w: number;
  lang: string;
  utm: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
  props?: Record<string, unknown>;
  duration?: number;
}
```

The server adds `ts`, `country`, `city`, `device`, `browser`, and `os`. IP addresses, full query strings, and form contents are never stored; only UTM values are retained from query parameters.
