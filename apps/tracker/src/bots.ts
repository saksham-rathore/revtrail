import { isbot } from "isbot";

export function shouldDropForBot(userAgent: string | null): boolean {
  return userAgent === null || userAgent.trim().length === 0 || isbot(userAgent);
}
