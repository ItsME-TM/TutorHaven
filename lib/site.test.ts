import { describe, expect, it } from "vitest";
import { parseSiteSettings, site } from "./site";

const VALID_ENV = {
  NEXT_PUBLIC_SITE_NAME: "TutorHaven",
  NEXT_PUBLIC_SITE_URL: "https://tutorhaven.lk",
  NEXT_PUBLIC_SITE_TAGLINE: "Find trusted tutors near you",
  NEXT_PUBLIC_CONTACT_EMAIL: "hello@tutorhaven.lk",
  NEXT_PUBLIC_DEFAULT_LOCALE: "en-LK",
};

describe("parseSiteSettings", () => {
  it("returns the settings when every value is valid", () => {
    expect(parseSiteSettings(VALID_ENV)).toEqual({
      name: "TutorHaven",
      url: "https://tutorhaven.lk",
      tagline: "Find trusted tutors near you",
      contactEmail: "hello@tutorhaven.lk",
      defaultLocale: "en-LK",
    });
  });

  it("removes a trailing slash from the site URL", () => {
    const settings = parseSiteSettings({
      ...VALID_ENV,
      NEXT_PUBLIC_SITE_URL: "https://tutorhaven.lk/",
    });
    expect(settings.url).toBe("https://tutorhaven.lk");
  });

  it("throws when the site name is missing", () => {
    const env = { ...VALID_ENV, NEXT_PUBLIC_SITE_NAME: undefined };
    expect(() => parseSiteSettings(env)).toThrow("NEXT_PUBLIC_SITE_NAME is required");
  });

  it("throws when the URL or email is invalid", () => {
    const env = {
      ...VALID_ENV,
      NEXT_PUBLIC_SITE_URL: "tutorhaven",
      NEXT_PUBLIC_CONTACT_EMAIL: "nope",
    };
    expect(() => parseSiteSettings(env)).toThrow(
      /NEXT_PUBLIC_SITE_URL[\s\S]*NEXT_PUBLIC_CONTACT_EMAIL/,
    );
  });

  it("throws when the locale has the wrong format", () => {
    const env = { ...VALID_ENV, NEXT_PUBLIC_DEFAULT_LOCALE: "english" };
    expect(() => parseSiteSettings(env)).toThrow("NEXT_PUBLIC_DEFAULT_LOCALE");
  });
});

describe("site", () => {
  it("is built from the NEXT_PUBLIC_* environment variables", () => {
    expect(site.name).toBe(process.env.NEXT_PUBLIC_SITE_NAME);
  });
});
