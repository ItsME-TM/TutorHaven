import { describe, expect, it } from "vitest";
import { parseSetCookie } from "./set-cookie";

describe("parseSetCookie", () => {
  it("reads a Neon Auth challenge cookie", () => {
    const cookie = parseSetCookie(
      "__Secure-neon-auth.session_challenge=abc%3D%3D; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax",
    );
    expect(cookie).toEqual({
      name: "__Secure-neon-auth.session_challenge",
      value: "abc==",
      path: "/",
      maxAge: 600,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
    });
  });

  it("keeps = inside values and reads Expires", () => {
    const cookie = parseSetCookie("a=b=c; Expires=Wed, 21 Oct 2026 07:28:00 GMT");
    expect(cookie?.value).toBe("b=c");
    expect(cookie?.expires?.toISOString()).toBe("2026-10-21T07:28:00.000Z");
  });

  it("ignores broken headers", () => {
    expect(parseSetCookie("=nope")).toBeNull();
    expect(parseSetCookie("")).toBeNull();
  });
});
