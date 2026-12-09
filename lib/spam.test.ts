import { describe, expect, it } from "vitest";
import { hashIp, isTurnstileConfigured, verifyTurnstile } from "./spam";

describe("hashIp", () => {
  const day = new Date("2026-12-10T08:00:00Z");

  it("never returns the raw IP and is stable within a day", () => {
    const hash = hashIp("203.0.113.7", "salt", day);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("203.0.113.7");
    expect(hashIp("203.0.113.7", "salt", new Date("2026-12-10T22:00:00Z"))).toBe(hash);
  });

  it("changes with the day and the salt", () => {
    const hash = hashIp("203.0.113.7", "salt", day);
    expect(hashIp("203.0.113.7", "salt", new Date("2026-12-11T08:00:00Z"))).not.toBe(hash);
    expect(hashIp("203.0.113.7", "other", day)).not.toBe(hash);
  });

  it("is empty without an IP, so the limit is skipped", () => {
    expect(hashIp("", "salt", day)).toBe("");
  });
});

describe("verifyTurnstile", () => {
  it("passes when Turnstile is not configured", async () => {
    expect(isTurnstileConfigured).toBe(false);
    expect(await verifyTurnstile("", "")).toBe(true);
  });
});
