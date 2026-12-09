import { describe, expect, it } from "vitest";
import { isValidSlug, slugify, suggestSlug } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("  Nimal  Perera (BSc) ")).toBe("nimal-perera-bsc");
  });

  it("drops accents and non-Latin script", () => {
    expect(slugify("Café මහනුවර Kandy")).toBe("cafe-kandy");
  });

  it("caps the length without a trailing hyphen", () => {
    const slug = slugify("a".repeat(59) + " bcd");
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("suggestSlug", () => {
  it("joins name, subject and town", () => {
    expect(suggestSlug("Nimal Perera", "Maths", "Kandy")).toBe("nimal-perera-maths-kandy");
  });
});

describe("isValidSlug", () => {
  it("accepts clean slugs and rejects bad or reserved ones", () => {
    expect(isValidSlug("nimal-perera")).toBe(true);
    expect(isValidSlug("Nimal")).toBe(false);
    expect(isValidSlug("a--b")).toBe(false);
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("placeholder")).toBe(false);
  });
});
