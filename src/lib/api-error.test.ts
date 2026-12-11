import { describe, expect, it } from "vitest";
import { apiErrorMessage, RATE_LIMITED_MESSAGE } from "./api-error";

describe("apiErrorMessage", () => {
  it("prefers the app's own message, even on a 429", () => {
    expect(apiErrorMessage(429, { ok: false, message: "The Solana network provider is busy (rate limited). Try again shortly." }, "fb")).toBe(
      "The Solana network provider is busy (rate limited). Try again shortly.",
    );
    expect(apiErrorMessage(502, { message: "Provider error" }, "fb")).toBe("Provider error");
  });

  it("uses the rate-limit message for a 429 that is not the app's JSON", () => {
    expect(apiErrorMessage(429, null, "fb")).toBe(RATE_LIMITED_MESSAGE); // non-JSON body (json() failed)
    expect(apiErrorMessage(429, "Too Many Requests", "fb")).toBe(RATE_LIMITED_MESSAGE);
    expect(apiErrorMessage(429, { error: "rate_limited" }, "fb")).toBe(RATE_LIMITED_MESSAGE);
    expect(apiErrorMessage(429, { message: "" }, "fb")).toBe(RATE_LIMITED_MESSAGE);
    expect(apiErrorMessage(429, { message: 42 }, "fb")).toBe(RATE_LIMITED_MESSAGE);
  });

  it("uses the fallback for other statuses without a message", () => {
    expect(apiErrorMessage(500, null, "fb")).toBe("fb");
    expect(apiErrorMessage(403, {}, "fb")).toBe("fb");
    expect(apiErrorMessage(200, ["x"], "fb")).toBe("fb");
  });

  it("caps long messages at 300 characters", () => {
    expect(apiErrorMessage(500, { message: "x".repeat(400) }, "fb")).toHaveLength(300);
  });
});
