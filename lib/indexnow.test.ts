import { afterEach, describe, expect, it, vi } from "vitest";
import { indexNowKey, indexNowPayload } from "./indexnow";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("indexNowKey", () => {
  it("is null when unset or malformed", () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect(indexNowKey()).toBeNull();
    vi.stubEnv("INDEXNOW_KEY", "short");
    expect(indexNowKey()).toBeNull();
  });

  it("accepts a valid key", () => {
    vi.stubEnv("INDEXNOW_KEY", "abc123-def456");
    expect(indexNowKey()).toBe("abc123-def456");
  });
});

describe("indexNowPayload", () => {
  it("builds absolute, de-duplicated URLs for this host", () => {
    expect(indexNowPayload("abc123-def456", ["/tutor/a", "/tutor/a", "/maths-tuition"])).toEqual({
      host: "example.test",
      key: "abc123-def456",
      keyLocation: "https://example.test/indexnow-key.txt",
      urlList: ["https://example.test/tutor/a", "https://example.test/maths-tuition"],
    });
  });
});
