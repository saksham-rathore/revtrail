import { initTrail } from "./boot";

try {
  initTrail(document.currentScript as HTMLScriptElement | null);
} catch {
  // This top-level guard also covers browsers with restricted document access.
}
