import { describe, expect, it } from "vitest";
import { diagnoseCallback } from "./sign-in-callback";

const params = (query: string) => new URLSearchParams(query);

describe("diagnoseCallback", () => {
  it("reports the code Neon Auth sent back", () => {
    const d = diagnoseCallback(params("next=%2Fdashboard&error=VERIFICATION_NOT_FOUND"), [
      "__Secure-neon-auth.session_challenge",
    ]);
    expect(d.reason).toBe("upstream_error");
    expect(d.upstreamError).toBe("VERIFICATION_NOT_FOUND");
    expect(d.loginError).toBe("callback");
  });

  it("spots a link opened without the browser's check cookie", () => {
    const d = diagnoseCallback(params("next=%2Fdashboard&neon_auth_session_verifier=abc"), ["_ga"]);
    expect(d.reason).toBe("missing_challenge_cookie");
    expect(d.hasVerifier).toBe(true);
    expect(d.hasChallengeCookie).toBe(false);
    expect(d.neonCookies).toEqual([]);
    expect(d.loginError).toBe("other_browser");
  });

  it("treats a challenge rejection as the other-browser case", () => {
    const d = diagnoseCallback(params("error=SESSION_CHALLENGE_COOKIE_NOT_FOUND"), []);
    expect(d.loginError).toBe("other_browser");
  });

  it("notes a callback with no verifier and no session", () => {
    const d = diagnoseCallback(params("next=%2Fdashboard"), []);
    expect(d.reason).toBe("missing_verifier");
  });

  it("falls back to no_session when cookies look right", () => {
    const d = diagnoseCallback(params(""), ["__Secure-neon-auth.session_token"]);
    expect(d.reason).toBe("no_session");
    expect(d.hasSessionCookie).toBe(true);
  });

  it("strips odd characters from the upstream code", () => {
    const d = diagnoseCallback(params("error=%3Cscript%3EBAD"), []);
    expect(d.upstreamError).toBe("scriptBAD");
  });
});
