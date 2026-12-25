import { describe, expect, it } from "vitest";
import { withVerifiedSsl } from "./env";

describe("withVerifiedSsl", () => {
  it("asks for a checked certificate", () => {
    expect(withVerifiedSsl("postgres://u:p@h/db?sslmode=require&channel_binding=require")).toBe(
      "postgres://u:p@h/db?sslmode=verify-full&channel_binding=require",
    );
    expect(withVerifiedSsl("postgres://u:p@h/db?a=1&sslmode=prefer")).toBe(
      "postgres://u:p@h/db?a=1&sslmode=verify-full",
    );
  });

  it("leaves other choices alone", () => {
    for (const url of [
      "",
      "postgres://u:p@localhost:5432/db",
      "postgres://u:p@h/db?sslmode=disable",
      "postgres://u:p@h/db?sslmode=verify-full",
      "postgres://u:p@h/db?uselibpqcompat=true&sslmode=require",
    ]) {
      expect(withVerifiedSsl(url)).toBe(url);
    }
  });
});
