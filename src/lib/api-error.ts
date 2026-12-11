/**
 * User-facing text for a failed request to one of Gekko Studio's own API
 * routes. Browser-safe (no imports).
 *
 * The app's own JSON error message always wins, so specific messages (for
 * example "The Solana network provider is busy") are kept. A 429 without
 * one (such as a platform firewall response, which is not the app's JSON)
 * gets a plain rate-limit message; anything else gets the caller's fallback.
 */

export const RATE_LIMITED_MESSAGE = "Too many requests. Please try again in a minute.";

export function apiErrorMessage(status: number, body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message.slice(0, 300);
  }
  return status === 429 ? RATE_LIMITED_MESSAGE : fallback;
}
