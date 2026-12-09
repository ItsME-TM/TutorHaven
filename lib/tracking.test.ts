import { describe, expect, it } from "vitest";
import { isBot, parseTrackParams, trackUrl } from "./tracking";

describe("tracking", () => {
  it("round-trips a track URL", () => {
    const url = new URL(trackUrl("nimal-perera", "call"), "https://example.com");
    expect(parseTrackParams(url.searchParams)).toEqual({
      slug: "nimal-perera",
      type: "call",
      page: "profile",
    });
  });

  it("rejects unknown types and odd slugs", () => {
    expect(parseTrackParams(new URLSearchParams("t=nimal&e=hack"))).toBeNull();
    expect(parseTrackParams(new URLSearchParams("t=../x&e=view"))).toBeNull();
  });

  it("ignores bots and empty user agents", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36")).toBe(false);
  });
});
